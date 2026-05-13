# SignalR — Real-time updates (Bangla)

> Server থেকে client কে push করা। Refresh ছাড়াই।

## কখন দরকার

- Notification ("Lab result ready")
- Live queue counter
- Chat
- Dashboard auto-update

## কীভাবে কাজ করে

- WebSocket connection (fallback: SSE, long polling)
- Bi-directional — server↔client দুদিকে call

## Setup

```csharp
services.AddSignalR();
app.UseEndpoints(e => e.MapHub<NotifyHub>("/hubs/notify"));
```

## Hub

```csharp
public class NotifyHub : Hub {
    public async Task SendToAll(string msg) {
        await Clients.All.SendAsync("Receive", msg);
    }
}
```

## Server থেকে push (controller থেকে)

```csharp
public class LabController {
    private readonly IHubContext<NotifyHub> _hub;
    public LabController(IHubContext<NotifyHub> hub) => _hub = hub;

    public async Task<IActionResult> CompleteResult(int id) {
        await _hub.Clients.User(doctorId).SendAsync("LabReady", id);
        return Ok();
    }
}
```

## Client (JS)

```javascript
const conn = new signalR.HubConnectionBuilder()
    .withUrl("/hubs/notify")
    .build();
conn.on("Receive", msg => alert(msg));
await conn.start();
```

## Groups

User group এ join — গ্রুপ এ broadcast:
```csharp
await Groups.AddToGroupAsync(Context.ConnectionId, "ward-5");
await Clients.Group("ward-5").SendAsync("NewPatient", ...);
```

## Scale — Redis backplane

Multiple server চললে SignalR Redis backplane লাগে — না হলে একটা server এর client অন্য server এর message পাবে না।

```csharp
services.AddSignalR().AddStackExchangeRedis("localhost:6379");
```

## Authentication

Hub এ `[Authorize]` কাজ করে। Connection request এ cookie/JWT যায়।

## Common mistake

- Connection lifetime manage না করা — leak
- বড় payload প্রতি client এ — bandwidth waste, group target করো
- No reconnect logic — flaky network এ down
- Sensitive info `Clients.All` এ broadcast — privacy

## পরবর্তী

- [ASPNET-11-RAZOR-BANGLA.md](ASPNET-11-RAZOR-BANGLA.md)
