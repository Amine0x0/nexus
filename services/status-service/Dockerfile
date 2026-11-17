FROM golang:1.26-alpine AS builder

WORKDIR /src

COPY services/status-service/go.mod ./
COPY services/status-service/ ./
RUN CGO_ENABLED=0 go build -o /admin-status .

FROM alpine:3.22

RUN adduser -D -H -u 10001 app

COPY --from=builder /admin-status /usr/local/bin/admin-status

USER app
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/admin-status"]
