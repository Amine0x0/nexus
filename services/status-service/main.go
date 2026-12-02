package main

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"
)

type authenticatedUser struct {
	UserTagID string `json:"userTagId"`
}

type seederUser struct {
	UserTagID string `json:"userTagId"`
	Username  string `json:"username"`
	Email     string `json:"email"`
	Role      string `json:"role"`
}

type seederUsersResponse struct {
	Users []seederUser `json:"users"`
}

type seederUserResponse struct {
	Data map[string]map[string]any `json:"data"`
}

type promoteUserRequest struct {
	UserTagID string `json:"userTagId"`
	Username  string `json:"username,omitempty"`
	Role      string `json:"role,omitempty"`
}

type serviceCheck struct {
	Name     string `json:"name"`
	Target   string `json:"target"`
	Protocol string `json:"protocol"`
}

type serviceStatus struct {
	Name   string `json:"name"`
	Status string `json:"status"`
}

var checks = []serviceCheck{
	{Name: "PostgreSQL", Target: "postgres:5432", Protocol: "tcp"},
	{Name: "PgBouncer", Target: "pgbouncer:6432", Protocol: "tcp"},
	{Name: "Redis", Target: "redis:6379", Protocol: "tcp"},
	{Name: "Kafka", Target: "kafka:29092", Protocol: "tcp"},
	{Name: "Mailpit", Target: "mailpit:1025", Protocol: "tcp"},
	{Name: "Chat service", Target: "chat-system:3000", Protocol: "tcp"},
	{Name: "Study service", Target: "study-service:3000", Protocol: "tcp"},
	{Name: "Schedule service", Target: "schedule-service:3002", Protocol: "tcp"},
	{Name: "Dashboard settings", Target: "dashboard-settings:3005", Protocol: "tcp"},
	{Name: "Auth service", Target: "auth-service:3333", Protocol: "tcp"},
	{Name: "User seeder", Target: "user-seeder:6969", Protocol: "tcp"},
	{Name: "Frontend", Target: "frontend:5173", Protocol: "tcp"},
	{Name: "Gateway", Target: "nginx:80", Protocol: "tcp"},
	{Name: "Admin status", Target: "127.0.0.1:8080", Protocol: "tcp"},
}

type server struct {
	client         *http.Client
	authURL        string
	seederURL      string
	seederKey      string
	seederAdminKey string
}

func jsonResponse(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}

func (s *server) currentUser(w http.ResponseWriter, r *http.Request) (authenticatedUser, bool) {
	cookie, err := r.Cookie("session")
	if err != nil || cookie.Value == "" {
		jsonResponse(w, http.StatusUnauthorized, map[string]string{"message": "Authentication required"})
		return authenticatedUser{}, false
	}

	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, s.authURL, nil)
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "Authentication service is unavailable"})
		return authenticatedUser{}, false
	}
	req.AddCookie(cookie)
	resp, err := s.client.Do(req)
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "Authentication service is unavailable"})
		return authenticatedUser{}, false
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusUnauthorized {
		jsonResponse(w, http.StatusUnauthorized, map[string]string{"message": "Authentication required"})
		return authenticatedUser{}, false
	}
	if resp.StatusCode != http.StatusOK {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "Could not validate session"})
		return authenticatedUser{}, false
	}

	var user authenticatedUser
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&user); err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "Authentication service returned an invalid profile"})
		return authenticatedUser{}, false
	}
	user.UserTagID = strings.TrimSpace(user.UserTagID)
	if user.UserTagID == "" {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "Authentication service returned an invalid profile"})
		return authenticatedUser{}, false
	}
	role, status := s.userRole(r.Context(), user.UserTagID)
	if status == http.StatusNotFound {
		jsonResponse(w, http.StatusForbidden, map[string]string{"message": "Administrator access required"})
		return authenticatedUser{}, false
	}
	if status != http.StatusOK {
		jsonResponse(w, status, map[string]string{"message": "Could not verify administrator access"})
		return authenticatedUser{}, false
	}
	if role != "ADMIN" {
		jsonResponse(w, http.StatusForbidden, map[string]string{"message": "Administrator access required"})
		return authenticatedUser{}, false
	}
	return user, true
}

func (s *server) userRole(ctx context.Context, userTagID string) (string, int) {
	target, err := url.Parse(s.seederURL + "/user")
	if err != nil {
		return "", http.StatusServiceUnavailable
	}
	query := target.Query()
	query.Set("userTagId", userTagID)
	query.Set("fields", "role")
	query.Set("schema", "auth")
	query.Set("table", "users")
	target.RawQuery = query.Encode()

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target.String(), nil)
	if err != nil {
		return "", http.StatusServiceUnavailable
	}
	req.Header.Set("X-Seeder-Key", s.seederKey)
	req.Header.Set("X-Seeder-Caller", "admin-status")
	resp, err := s.client.Do(req)
	if err != nil {
		return "", http.StatusServiceUnavailable
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound {
		return "", http.StatusNotFound
	}
	if resp.StatusCode != http.StatusOK {
		return "", http.StatusServiceUnavailable
	}

	var account seederUserResponse
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&account); err != nil {
		return "", http.StatusServiceUnavailable
	}
	authUser, exists := account.Data["auth.users"]
	if !exists {
		return "", http.StatusServiceUnavailable
	}
	role, valid := authUser["role"].(string)
	if !valid || (role != "USER" && role != "GUEST" && role != "ADMIN") {
		return "", http.StatusServiceUnavailable
	}
	return role, http.StatusOK
}

func (s *server) statusHandler(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.currentUser(w, r); !ok {
		return
	}
	results := make([]serviceStatus, len(checks))
	var group sync.WaitGroup
	for i, check := range checks {
		group.Add(1)
		go func(i int, check serviceCheck) {
			defer group.Done()
			ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
			defer cancel()
			conn, err := (&net.Dialer{}).DialContext(ctx, check.Protocol, check.Target)
			state := "operational"
			if err != nil {
				state = "unavailable"
			} else {
				_ = conn.Close()
			}
			results[i] = serviceStatus{Name: check.Name, Status: state}
		}(i, check)
	}
	group.Wait()
	overall := "operational"
	for _, result := range results {
		if result.Status != "operational" {
			overall = "degraded"
			break
		}
	}
	jsonResponse(w, http.StatusOK, map[string]any{
		"status":    overall,
		"services":  results,
		"checkedAt": time.Now().UTC(),
	})
}

func (s *server) usersHandler(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.currentUser(w, r); !ok {
		return
	}
	req, err := http.NewRequestWithContext(r.Context(), http.MethodGet, s.seederURL+"/users", nil)
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "User seeder configuration is unavailable"})
		return
	}
	req.Header.Set("X-Seeder-Admin-Key", s.seederAdminKey)
	req.Header.Set("X-Seeder-Caller", "admin-status")
	resp, err := s.client.Do(req)
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "User seeder is unavailable"})
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		forwardSeederError(w, resp)
		return
	}
	var body seederUsersResponse
	if err := json.NewDecoder(io.LimitReader(resp.Body, 8<<20)).Decode(&body); err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "User seeder returned an invalid user list"})
		return
	}
	jsonResponse(w, http.StatusOK, body)
}

func (s *server) deleteUserHandler(w http.ResponseWriter, r *http.Request) {
	admin, ok := s.currentUser(w, r)
	if !ok {
		return
	}
	userTagID := strings.TrimSpace(r.URL.Query().Get("userTagId"))
	if userTagID == "" {
		jsonResponse(w, http.StatusBadRequest, map[string]string{"message": "userTagId is required"})
		return
	}
	if userTagID == admin.UserTagID {
		jsonResponse(w, http.StatusConflict, map[string]string{"message": "The administrator account cannot be deleted here"})
		return
	}

	role, roleStatus := s.userRole(r.Context(), userTagID)
	if roleStatus == http.StatusNotFound {
		jsonResponse(w, http.StatusNotFound, map[string]string{"message": "User was not found"})
		return
	}
	if roleStatus != http.StatusOK {
		jsonResponse(w, roleStatus, map[string]string{"message": "Could not verify the user's role"})
		return
	}
	if role == "ADMIN" {
		jsonResponse(w, http.StatusConflict, map[string]string{"message": "Administrator accounts cannot be deleted here"})
		return
	}
	if role != "USER" {
		jsonResponse(w, http.StatusConflict, map[string]string{"message": "Only regular users can be deleted"})
		return
	}

	target, err := url.Parse(s.seederURL + "/user")
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "User seeder configuration is unavailable"})
		return
	}
	query := target.Query()
	query.Set("userTagId", userTagID)
	target.RawQuery = query.Encode()
	req, err := http.NewRequestWithContext(r.Context(), http.MethodDelete, target.String(), nil)
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "User seeder configuration is unavailable"})
		return
	}
	req.Header.Set("X-Seeder-Admin-Key", s.seederAdminKey)
	req.Header.Set("X-Seeder-Caller", "admin-status")
	resp, err := s.client.Do(req)
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "User seeder is unavailable"})
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound {
		jsonResponse(w, http.StatusNotFound, map[string]string{"message": "User was not found"})
		return
	}
	if resp.StatusCode != http.StatusOK {
		forwardSeederError(w, resp)
		return
	}
	jsonResponse(w, http.StatusOK, map[string]string{"message": fmt.Sprintf("User %s was deleted", userTagID)})
}

func (s *server) promoteUserHandler(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.currentUser(w, r); !ok {
		return
	}
	var body promoteUserRequest
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&body); err != nil {
		jsonResponse(w, http.StatusBadRequest, map[string]string{"message": "Request body must be valid JSON"})
		return
	}
	userTagID := strings.TrimSpace(body.UserTagID)
	if userTagID == "" {
		jsonResponse(w, http.StatusBadRequest, map[string]string{"message": "userTagId is required"})
		return
	}

	_, roleStatus := s.userRole(r.Context(), userTagID)
	if roleStatus == http.StatusNotFound {
		jsonResponse(w, http.StatusNotFound, map[string]string{"message": "User was not found"})
		return
	}
	if roleStatus != http.StatusOK {
		jsonResponse(w, roleStatus, map[string]string{"message": "Could not verify the user's role"})
		return
	}

	fields := make(map[string]string)
	if strings.TrimSpace(body.Username) != "" {
		fields["username"] = strings.TrimSpace(body.Username)
	}
	requestedRole := strings.ToUpper(strings.TrimSpace(body.Role))
	if requestedRole != "" {
		switch requestedRole {
		case "ADMIN", "USER", "GUEST":
			fields["role"] = requestedRole
		default:
			jsonResponse(w, http.StatusBadRequest, map[string]string{"message": "Role must be one of ADMIN, USER, or GUEST"})
			return
		}
	}
	if len(fields) == 0 {
		jsonResponse(w, http.StatusBadRequest, map[string]string{"message": "At least one field to update is required"})
		return
	}

	target, err := url.Parse(s.seederURL + "/user")
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "User seeder configuration is unavailable"})
		return
	}
	query := target.Query()
	query.Set("schema", "auth")
	query.Set("table", "users")
	target.RawQuery = query.Encode()
	payload, err := json.Marshal(map[string]any{
		"userTagId": userTagID,
		"fields":    fields,
	})
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "User seeder configuration is unavailable"})
		return
	}
	req, err := http.NewRequestWithContext(r.Context(), http.MethodPatch, target.String(), strings.NewReader(string(payload)))
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "User seeder configuration is unavailable"})
		return
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Seeder-Key", s.seederKey)
	req.Header.Set("X-Seeder-Caller", "admin-status")
	resp, err := s.client.Do(req)
	if err != nil {
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "User seeder is unavailable"})
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound {
		jsonResponse(w, http.StatusNotFound, map[string]string{"message": "User was not found"})
		return
	}
	if resp.StatusCode != http.StatusOK {
		forwardSeederError(w, resp)
		return
	}
	jsonResponse(w, http.StatusOK, map[string]string{"message": fmt.Sprintf("User %s was updated", userTagID), "role": requestedRole})
}

func main() {
	s := &server{
		client:         &http.Client{Timeout: 5 * time.Second},
		authURL:        env("AUTH_VERIFY_URL", "http://auth-service:3333/api/auth/verify"),
		seederURL:      strings.TrimRight(env("SEEDER_URL", "http://user-seeder:6969"), "/"),
		seederKey:      os.Getenv("SEEDER_KEY"),
		seederAdminKey: os.Getenv("SEEDER_ADMIN_KEY"),
	}
	if s.seederKey == "" {
		log.Fatal("SEEDER_KEY must be configured")
	}
	if s.seederAdminKey == "" {
		log.Fatal("SEEDER_ADMIN_KEY must be configured")
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		jsonResponse(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	mux.HandleFunc("GET /status", s.statusHandler)
	mux.HandleFunc("GET /users", s.usersHandler)
	mux.HandleFunc("DELETE /users", s.deleteUserHandler)
	mux.HandleFunc("PATCH /users", s.promoteUserHandler)

	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		mux.ServeHTTP(w, r)
	})
	log.Fatal(http.ListenAndServe(":8080", handler))
}

func env(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func forwardSeederError(w http.ResponseWriter, resp *http.Response) {
	status := resp.StatusCode
	var body map[string]any
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&body); err != nil {
		body = nil
	}

	message := "The account service could not complete the request"
	if body != nil {
		if value, ok := body["message"].(string); ok && strings.TrimSpace(value) != "" {
			message = value
		}
	}

	switch status {
	case http.StatusBadRequest, http.StatusUnauthorized, http.StatusForbidden,
		http.StatusNotFound, http.StatusConflict, http.StatusUnprocessableEntity:
		jsonResponse(w, status, map[string]string{"message": message})
	case http.StatusServiceUnavailable:
		jsonResponse(w, http.StatusServiceUnavailable, map[string]string{"message": "The account service is unavailable"})
	default:
		jsonResponse(w, http.StatusBadGateway, map[string]string{"message": "The account service could not complete the request"})
	}
}
