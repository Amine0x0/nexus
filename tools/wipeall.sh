
#do not use unless necessary , kims7 kolchi literally, good for debug for fresh testing
[ -n "$(docker ps -a -q)" ] && docker stop $(docker ps -a -q); docker system prune -a --volumes -f