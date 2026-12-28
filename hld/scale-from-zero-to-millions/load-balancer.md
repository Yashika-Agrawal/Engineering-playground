---
title: "Load Balancer & Horizontal Scaling"
shortTitle: "Load Balancer"
summary: "How a load balancer distributes traffic across multiple servers to eliminate single points of failure and scale horizontally."
domain: hld
kind: concept
why: "A single server hits hardware limits and creates a single point of failure; a load balancer lets you add servers behind one public endpoint."
level: beginner
tags: [hld, load-balancer, scaling, availability]
order: 1
status: published
area: backend
problems:
  - "Single server cannot handle traffic spikes or goes down"
  - "How to distribute requests across multiple backend servers"
quiz:
  question: "Why do backend web servers sit on private IPs behind a load balancer?"
  options:
    - "Private IPs are faster than public IPs on the internet"
    - "Clients only talk to the load balancer's public IP, keeping servers unreachable directly and easy to add or remove"
    - "Load balancers cannot forward traffic to public IPs"
    - "DNS only resolves private IP addresses"
  answer: 1
---

# Load Balancer & Horizontal Scaling

```mermaid
flowchart LR
    U["Users (Web / Mobile)"] -->|Public IP| LB["Load Balancer"]
    LB -->|Private IP| W1["Web Server 1"]
    LB -->|Private IP| W2["Web Server 2"]
    LB -.->|Health check fails - traffic stopped| W3["Web Server 3 (Down)"]
```

## Vertical vs. Horizontal Scaling

- **Vertical scaling (scale up):** Add more CPU/RAM to one machine. Simple, but hits a hard hardware ceiling and still has a **single point of failure (SPOF)**.
- **Horizontal scaling (scale out):** Add more servers to a pool. No hard ceiling and survives individual machine failures.

## What a Load Balancer Does

A load balancer sits in front of your web servers and distributes incoming requests evenly across healthy instances:

1. **Single public entry point:** Users connect to the load balancer's **public IP**; web servers only have **private IPs** and communicate with the LB over a private network (better security and simpler DNS).
2. **Failover & health checks:** If Server 3 crashes, the LB stops routing traffic to it and sends requests to Servers 1 and 2.
3. **Elasticity:** When traffic spikes, you add more servers to the pool without changing client configuration.

## Common Routing Algorithms

- **Round Robin:** Cycles through servers sequentially.
- **Least Connections:** Sends the next request to the server with the fewest active connections.
- **IP Hash:** Maps client IP to a specific server (useful only if you still have sticky sessions).

**Revision takeaway:** Scale out with multiple web servers behind a load balancer so no single machine crash takes down your app.
