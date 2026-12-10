#!/bin/sh

dir_owner=$(stat -c "%u:%g" "${CAPTURES_PATH}")

if [ "${dir_owner}" = "0:0" ]; then
    chown node:node "${CAPTURES_PATH}"
fi

exec su node -c "exec ./node_modules/.bin/fastify start -l info app.js -a 0.0.0.0 -p 8085"