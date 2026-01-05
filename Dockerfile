# Étape 1 : Build
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

# On passe les arguments de build pour Firebase
ARG REACT_APP_FIREBASE_API_KEY
ARG REACT_APP_FIREBASE_AUTH_DOMAIN
ARG REACT_APP_FIREBASE_PROJECT_ID
ARG REACT_APP_FIREBASE_STORAGE_BUCKET
ARG REACT_APP_FIREBASE_MESSAGING_SENDER_ID
ARG REACT_APP_FIREBASE_APP_ID

RUN npm run build

# Étape 2 : Nginx sur le port 7860
FROM nginx:stable-alpine

# Création de l'utilisateur demandé par Hugging Face
RUN adduser -D -u 1000 user
USER user

COPY --from=build /app/build /usr/share/nginx/html

# Config Nginx pour le port 7860 et React Router
# Note: On écrit la config dans un endroit où l'utilisateur 1000 a accès
RUN echo "server { listen 7860; location / { root /usr/share/nginx/html; index index.html index.htm; try_files \$uri \$uri/ /index.html; } }" > /tmp/default.conf

# Commande pour lancer Nginx en utilisant la config perso
CMD ["nginx", "-g", "daemon off;", "-c", "/tmp/default.conf"]