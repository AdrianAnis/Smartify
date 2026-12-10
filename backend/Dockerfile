FROM golang:1.27.2-alpine AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server

FROM alpine:3.20 AS runner
RUN apk add --no-cache ca-certificates tzdata \
  && addgroup -S -g 1001 app && adduser -S -u 1001 -G app app
COPY --from=builder /out/server /usr/local/bin/server
USER app
ENV PORT=8080
EXPOSE 8080
CMD ["server"]
