FROM alpine:3.21
RUN apk add --no-cache pgbouncer postgresql16-client \
    && addgroup -S pgbouncer \
    && adduser -S -G pgbouncer -H -s /sbin/nologin pgbouncer \
    && mkdir -p /etc/pgbouncer /var/run/pgbouncer \
    && chown -R pgbouncer:pgbouncer /etc/pgbouncer /var/run/pgbouncer
COPY --chown=pgbouncer:pgbouncer pgbouncer.ini.tmpl /etc/pgbouncer/pgbouncer.ini.tmpl
COPY --chmod=755 entrypoint.sh /entrypoint.sh
USER pgbouncer
EXPOSE 6432
ENTRYPOINT ["/entrypoint.sh"]