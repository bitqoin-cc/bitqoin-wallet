# Stage 1: Build the Meteor 3 app
FROM node:22-bookworm AS builder

RUN apt-get update && apt-get install -y \
    curl ca-certificates python3 make g++ libusb-1.0-0-dev libudev-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Meteor 3.6.1
RUN curl -sL "https://install.meteor.com/?release=3.6.1" | sh
ENV PATH="/root/.meteor:${PATH}"

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN meteor build --directory /build --server-only --allow-superuser

# Stage 2: Lightweight Node.js runtime
FROM node:22-bookworm-slim

WORKDIR /app
COPY --from=builder /build/bundle ./

WORKDIR /app/programs/server
RUN npm install --omit=dev

WORKDIR /app
ENV PORT=3000
EXPOSE 3000

CMD ["node", "main.js"]
