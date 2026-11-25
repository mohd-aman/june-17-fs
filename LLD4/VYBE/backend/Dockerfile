FROM node:26-alpine
WORKDIR /app
COPY package*.json ./
# strict install without dev dependency 
RUN npm ci --omit=dev
# copies everything in the backend folder into /app. The first dot is "here, on my laptop", the second is "the current folder in the image", which is /app.
COPY . .  
EXPOSE 3000
# CMD is the command a container runs when it starts
CMD ["node", "server.js"]