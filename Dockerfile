# UI build (Wiregasm WASM assets come from @goodtools/wiregasm)
ARG WEBSHARK_UI_MODE=full

FROM node:24-bookworm AS ui
ARG WEBSHARK_UI_MODE

RUN apt-get update \
    && apt-get install -y --no-install-recommends git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src

COPY scripts/vendor-offline-fonts.sh /usr/src/vendor-offline-fonts.sh
COPY ui /usr/src/webshark-ui

RUN chmod +x /usr/src/vendor-offline-fonts.sh \
    && cd /usr/src/webshark-ui \
    && npm ci \
    && case "${WEBSHARK_UI_MODE}" in kiosk) npm run build:kiosk ;; static) npm run build:static ;; embedded) npm run build:embedded ;; *) npm run build ;; esac \
    && mkdir -p /usr/src/web \
    && cp -a dist/webshark/. /usr/src/web/ \
    && sed -i 's|href="/"|href="/webshark/"|g' /usr/src/web/index.html \
    && /usr/src/vendor-offline-fonts.sh /usr/src/web

# Runtime
FROM node:24-alpine

# Apply available Alpine security updates
RUN apk upgrade --no-cache

RUN mkdir -p /captures \
    && chown -R node:node /captures

ENV CAPTURES_PATH=/captures/
ENV UPLOAD_MAX_BYTES=2147483648

COPY --chown=node . /usr/src/node-webshark
COPY --from=ui /usr/src/web /usr/src/node-webshark/web

VOLUME /captures

WORKDIR /usr/src/node-webshark/api

# Install production dependencies and remove npm from runtime
RUN npm install --omit=dev \
    && rm -rf /usr/local/lib/node_modules/npm \
              /usr/local/bin/npm \
              /usr/local/bin/npx \
              /root/.npm

EXPOSE 8085

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "require('http').get('http://127.0.0.1:8085/webshark/',r=>{console.log('HTTP status:',r.statusCode);process.exit(r.statusCode===200?0:1)}).on('error',e=>{console.error(e.message);process.exit(1)})"

ENTRYPOINT ["/usr/src/node-webshark/entrypoint.sh"]