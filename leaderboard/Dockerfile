FROM node:22-slim
WORKDIR /app
COPY leaderboard/firestore.js leaderboard/http.js leaderboard/service.js ./leaderboard/
COPY scripts/community.js scripts/catalogue-v1.9.js ./scripts/
COPY js/catalogue.js js/distance-calc.js ./js/
COPY data/dimensions.json data/systems.json data/placements-v1.9.json data/first-matches-v1.json ./data/
USER node
ENV PORT=8080
CMD ["node", "leaderboard/http.js"]
