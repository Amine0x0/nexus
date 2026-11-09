FROM alpine:3.22 AS certs

RUN apk add --no-cache openssl

RUN mkdir -p /certs \
    && openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
       -keyout /certs/tls.key -out /certs/tls.crt \
       -subj "/CN=nexuscampus.local" \
       -addext "subjectAltName=DNS:localhost,DNS:nexuscampus.local,IP:127.0.0.1"

FROM nginx:1.27-alpine

RUN rm -f /etc/nginx/conf.d/default.conf

COPY nginx.conf   /etc/nginx/nginx.conf

COPY conf.d/      /etc/nginx/conf.d/

COPY snippets/    /etc/nginx/snippets/

COPY templates/   /etc/nginx/templates/

COPY --from=certs /certs/ /etc/nginx/certs/

ENV GATEWAY_HTTPS_PORT=8443

ENV NGINX_ENVSUBST_FILTER=GATEWAY_HTTPS_PORT

EXPOSE 80 443
