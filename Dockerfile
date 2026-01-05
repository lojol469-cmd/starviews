# Étape 1 : Build
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./

# CORRECTION ICI : Ajout de --legacy-peer-deps pour ignorer les conflits de versions
RUN npm install --legacy-peer-deps

COPY . .

# On passe les arguments de build pour Firebase
ARG REACT_APP_FIREBASE_API_KEY
ARG REACT_APP_FIREBASE_AUTH_DOMAIN
ARG REACT_APP_FIREBASE_PROJECT_ID
ARG REACT_APP_FIREBASE_STORAGE_BUCKET
ARG REACT_APP_FIREBASE_MESSAGING_SENDER_ID
ARG REACT_APP_FIREBASE_APP_ID

# Injection des variables pour le build React
ENV REACT_APP_FIREBASE_API_KEY=$REACT_APP_FIREBASE_API_KEY
ENV REACT_APP_FIREBASE_AUTH_DOMAIN=$REACT_APP_FIREBASE_AUTH_DOMAIN
ENV REACT_APP_FIREBASE_PROJECT_ID=$REACT_APP_FIREBASE_PROJECT_ID
ENV REACT_APP_FIREBASE_STORAGE_BUCKET=$REACT_APP_FIREBASE_STORAGE_BUCKET
ENV REACT_APP_FIREBASE_MESSAGING_SENDER_ID=$REACT_APP_FIREBASE_MESSAGING_SENDER_ID
ENV REACT_APP_FIREBASE_APP_ID=$REACT_APP_FIREBASE_APP_ID

RUN npm run build

# Étape 2 : Nginx sur le port 7860
FROM nginx:stable-alpine

# Création de l'utilisateur demandé par Hugging Face
RUN adduser -D -u 1000 user

# Copie du build React vers Nginx
COPY --from=build /app/build /usr/share/nginx/html

# Config Nginx pour le port 7860 et React Router
RUN echo "server { listen 7860; location / { root /usr/share/nginx/html; index index.html index.htm; try_files \$uri \$uri/ /index.html; } }" > /etc/nginx/conf.d/default.conf

# Donner les droits à l'utilisateur 1000 sur les dossiers Nginx (Nécessaire sur HF)
RUN touch /var/run/nginx.pid && \
    chown -R user:user /var/run/nginx.pid /var/cache/nginx /var/log/nginx /etc/nginx/conf.d

USER user
EXPOSE 7860
CMD ["nginx", "-g", "daemon off;"]