FROM golang:1.26-alpine AS builder

WORKDIR /src

COPY services/UserSeeder/go.mod services/UserSeeder/go.sum ./
RUN go mod download

COPY services/UserSeeder/ ./
RUN CGO_ENABLED=0 go build -o /user-seeder .

FROM alpine:3.22

RUN adduser -D -H -u 10001 app

COPY --from=builder /user-seeder /usr/local/bin/user-seeder

USER app
EXPOSE 6969
ENTRYPOINT ["/usr/local/bin/user-seeder"]
