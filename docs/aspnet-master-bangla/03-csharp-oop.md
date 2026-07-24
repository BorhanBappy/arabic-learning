# অধ্যায় ০৩ — OOP ও Composition: class, interface, polymorphism, SOLID

> Inheritance শেখানো হয় OOP-র মূল স্তম্ভ হিসেবে। বাস্তবে সিনিয়র ডেভেলপাররা এটা সবচেয়ে কম ব্যবহার করেন। এই অধ্যায়ে শিখবেন **কেন**, এবং বদলে কী করবেন।

---

## ৩.১ কেন দরকার

খারাপ OOP-র লক্ষণ, যা আপনি হয়তো নিজের কোডেই দেখেছেন:

```csharp
⛔ public class BaseService
   {
       protected DbContext Db;
       protected ILogger Logger;
       protected IEmailSender Email;
       protected ICache Cache;
       protected virtual void OnBeforeSave() { }
       // ৪০টা service এটা inherit করে
       // একটা নতুন dependency লাগলে ৪০টাই বদলাতে হয়
   }
```

```csharp
⛔ if (user.Type == "Admin") { ... }
   else if (user.Type == "Doctor") { ... }
   else if (user.Type == "Nurse") { ... }
   // নতুন role এলে ১৭ জায়গায় এই if বদলাতে হয়
```

OOP-র আসল লক্ষ্য "class বানানো" না — **পরিবর্তনকে এক জায়গায় সীমিত রাখা**। এই অধ্যায় সেই দক্ষতার।

---

## ৩.২ ভিত্তি — চারটি স্তম্ভ, বাস্তব অর্থে

| স্তম্ভ | পাঠ্যবইয়ের সংজ্ঞা | বাস্তবে যা মানে |
|---|---|---|
| **Encapsulation** | ডেটা লুকানো | invalid state তৈরি করা **অসম্ভব** করা |
| **Abstraction** | জটিলতা লুকানো | ভোক্তাকে শুধু "কী" দেখানো, "কীভাবে" না |
| **Inheritance** | is-a সম্পর্ক | ⚠️ সবচেয়ে কম ব্যবহার করুন |
| **Polymorphism** | এক interface, বহু রূপ | `if/else` চেইন মুছে ফেলা |

### Encapsulation — "private field" এর চেয়ে অনেক বেশি

```csharp
⛔ public class Order
   {
       public List<OrderLine> Lines { get; set; } = new();
       public decimal Total { get; set; }
       public OrderStatus Status { get; set; }
   }
   // যেকেউ Lines.Clear() করতে পারে, Total ভুল করে দিতে পারে,
   // Cancelled order-কে আবার Shipped করতে পারে
```

```csharp
✅ public sealed class Order
   {
       private readonly List<OrderLine> _lines = [];

       public IReadOnlyList<OrderLine> Lines => _lines;
       public decimal Total => _lines.Sum(l => l.LineTotal);   // derived, সেট করা যায় না
       public OrderStatus Status { get; private set; } = OrderStatus.Draft;

       public void AddLine(Product product, int qty)
       {
           if (Status != OrderStatus.Draft)
               throw new InvalidOperationException("Draft ছাড়া লাইন যোগ করা যায় না");
           if (qty <= 0)
               throw new ArgumentOutOfRangeException(nameof(qty));

           _lines.Add(new OrderLine(product.Id, qty, product.Price));
       }

       public void Submit()
       {
           if (_lines.Count == 0)
               throw new InvalidOperationException("খালি অর্ডার জমা দেওয়া যায় না");
           Status = OrderStatus.Submitted;
       }
   }
```

**পার্থক্যটা লক্ষ্য করুন:** দ্বিতীয় version-এ একটা invalid `Order` **তৈরি করাই যায় না**। এটাই encapsulation-এর আসল উদ্দেশ্য।

📌 **নিয়ম:** যদি একটা property-র জন্য কোনো ব্যবসায়িক নিয়ম থাকে, সেটা `public set` হতে পারে না।

---

## ৩.৩ Inheritance — এবং কেন এটা এড়াবেন

```csharp
public abstract class Notification
{
    public abstract Task SendAsync(string to, string body, CancellationToken ct);
    protected string Format(string body) => body.Trim();
}

public sealed class EmailNotification : Notification
{
    public override Task SendAsync(string to, string body, CancellationToken ct) { ... }
}
```

### Inheritance-এর সমস্যাগুলো

**১. Fragile base class** — base-এ পরিবর্তন সব derived class ভাঙে।

**২. একটাই base পাওয়া যায়** — C# multiple inheritance দেয় না।

**৩. Coupling সবচেয়ে শক্ত** — derived class base-এর protected member, constructor order, virtual method call sequence — সবের উপর নির্ভরশীল।

**৪. ⛔ Base constructor থেকে virtual call — ক্লাসিক bug:**

```csharp
public abstract class Base
{
    protected Base() => Initialize();          // ⛔ বিপজ্জনক
    protected abstract void Initialize();
}

public sealed class Derived : Base
{
    private readonly List<int> _items = [];    // এখনো null!
    protected override void Initialize() => _items.Add(1);  // NullReferenceException
}
```
কারণ: base constructor derived-এর field initializer-এর **আগে** চলে।

### Liskov Substitution Principle লঙ্ঘন

```csharp
⛔ public class Rectangle
   {
       public virtual int Width { get; set; }
       public virtual int Height { get; set; }
       public int Area => Width * Height;
   }

   public class Square : Rectangle
   {
       public override int Width { set { base.Width = base.Height = value; } }
       public override int Height { set { base.Width = base.Height = value; } }
   }

   void Test(Rectangle r)
   {
       r.Width = 5; r.Height = 4;
       Assert.Equal(20, r.Area);   // Square পাস করলে 16! ভেঙে গেল
   }
```

গণিতে square একটা rectangle — কিন্তু **আচরণে না**। LSP বলে: derived type কে base type-এর জায়গায় বসালে প্রোগ্রামের সঠিকতা নষ্ট হওয়া চলবে না।

### ✅ বদলে: Composition

```csharp
// Inheritance-এর বদলে dependency
public sealed class OrderService(
    IOrderRepository repository,
    IPricingCalculator pricing,
    INotificationSender notifier,
    ILogger<OrderService> logger)          // ← C# 12 primary constructor
{
    public async Task<Order> PlaceAsync(OrderRequest req, CancellationToken ct)
    {
        var order = Order.Create(req.CustomerId);
        foreach (var line in req.Lines)
            order.AddLine(await repository.GetProductAsync(line.ProductId, ct), line.Qty);

        order.ApplyPricing(pricing.Calculate(order));
        await repository.SaveAsync(order, ct);
        await notifier.SendAsync(req.CustomerId, "অর্ডার গৃহীত", ct);

        logger.LogInformation("Order {OrderId} placed", order.Id);
        return order;
    }
}
```

📌 **থাম্বরুল:**
- একই *আচরণ* শেয়ার করতে চান → **composition** (dependency inject করুন)
- একই *চুক্তি* শেয়ার করতে চান → **interface**
- সত্যিকারের is-a + বন্ধ শ্রেণিবিন্যাস → inheritance (বিরল)

---

## ৩.৪ `sealed` — ডিফল্টে ব্যবহার করুন

```csharp
public sealed class InvoiceCalculator { }
```

**কেন:**
- ✅ JIT devirtualize করতে পারে → virtual call inline হয় → দ্রুত
- ✅ কেউ ভুলভাবে extend করে invariant ভাঙতে পারবে না
- ✅ ডিজাইনের উদ্দেশ্য স্পষ্ট হয়

📌 **নিয়ম:** "extension-এর জন্য ডিজাইন করা হয়েছে" — এটা প্রমাণ করতে না পারলে class `sealed` করুন। C#-এ ডিফল্ট `sealed` না হওয়া ভাষা-ডিজাইনের একটা স্বীকৃত ভুল।

---

## ৩.৫ Interface — গভীরে

```csharp
public interface IPaymentGateway
{
    Task<PaymentResult> ChargeAsync(Money amount, CardToken token, CancellationToken ct);
    Task<RefundResult> RefundAsync(TransactionId id, Money amount, CancellationToken ct);
}
```

### Explicit implementation

```csharp
public sealed class FileRepository : IDisposable, IAsyncDisposable
{
    void IDisposable.Dispose() { }              // শুধু IDisposable-এ cast করে কল করা যাবে
    public ValueTask DisposeAsync() => default; // সাধারণভাবে কল করা যাবে
}
```

কখন লাগে:
- দুটো interface-এ একই signature-এর member, ভিন্ন আচরণ দরকার
- Interface-এর member public API-তে দেখাতে চান না

### Default interface method (C# 8+)

```csharp
public interface ILogger
{
    void Log(LogLevel level, string message);

    // default implementation — সব implementer পাবে
    void LogInfo(string message) => Log(LogLevel.Info, message);
    void LogError(string message) => Log(LogLevel.Error, message);
}
```

⚠️ **সাবধানে ব্যবহার করুন।** এটা তৈরি হয়েছিল মূলত **existing interface-এ breaking change ছাড়া member যোগ করার** জন্য — "interface-এ কোড লেখার" জন্য না। Default method গুলো:
- Class থেকে সরাসরি কল করা যায় না, interface-এ cast করতে হয়
- Virtual dispatch-এর নিয়ম জটিল করে তোলে
- State রাখতে পারে না

### Static abstract member (C# 11+) — generic math

```csharp
public interface IParsable<TSelf> where TSelf : IParsable<TSelf>
{
    static abstract TSelf Parse(string s, IFormatProvider? provider);
}

// ব্যবহার:
public static T ParseAll<T>(IEnumerable<string> input) where T : IParsable<T>
    => input.Select(s => T.Parse(s, CultureInfo.InvariantCulture)).ToList();
```

এটাই `INumber<T>`-এর ভিত্তি — এখন generic-এ `+`, `*` লেখা যায়:

```csharp
public static T Sum<T>(IEnumerable<T> values) where T : INumber<T>
{
    T total = T.Zero;
    foreach (var v in values) total += v;
    return total;
}
Sum([1, 2, 3]);        // int
Sum([1.5m, 2.5m]);     // decimal — একই কোড
```

### 🚀 C# 14 — Extension members

C# 14-এ extension শুধু method-এ সীমাবদ্ধ নয়; property, static member — সবই লেখা যায় নতুন `extension` block দিয়ে:

```csharp
public static class EnumerableExtensions
{
    extension<T>(IEnumerable<T> source)
    {
        // extension property
        public bool IsEmpty => !source.Any();

        // extension method
        public IEnumerable<T> WhereNotNull() => source.Where(x => x is not null);
    }

    extension<T>(IEnumerable<T>)
    {
        // extension static member
        public static IEnumerable<T> Empty => [];
    }
}

// ব্যবহার:
if (items.IsEmpty) { }
```

📌 পুরোনো `this` syntax এখনো কাজ করে এবং বেশিরভাগ ক্ষেত্রেই যথেষ্ট। নতুন syntax তখন নিন যখন property বা static member দরকার।

---

## ৩.৬ Polymorphism — `if/else` চেইন মারার হাতিয়ার

### সমস্যা

```csharp
⛔ public decimal CalculateDiscount(Customer c, decimal amount) => c.Tier switch
   {
       "Bronze" => amount * 0.02m,
       "Silver" => amount * 0.05m,
       "Gold"   => amount * 0.10m,
       _        => 0m
   };
   // নতুন tier এলে এই method + আরও ৮ জায়গা বদলাতে হবে
```

### সমাধান ১: Strategy + DI

```csharp
public interface IDiscountPolicy
{
    string Tier { get; }
    decimal Calculate(decimal amount);
}

public sealed class GoldDiscount : IDiscountPolicy
{
    public string Tier => "Gold";
    public decimal Calculate(decimal amount) => amount * 0.10m;
}

public sealed class DiscountService(IEnumerable<IDiscountPolicy> policies)
{
    private readonly Dictionary<string, IDiscountPolicy> _map =
        policies.ToDictionary(p => p.Tier, StringComparer.OrdinalIgnoreCase);

    public decimal Calculate(string tier, decimal amount) =>
        _map.TryGetValue(tier, out var policy) ? policy.Calculate(amount) : 0m;
}

// Program.cs — নতুন tier যোগ করা মানে শুধু একটা নতুন class + একটা লাইন
builder.Services.AddSingleton<IDiscountPolicy, BronzeDiscount>();
builder.Services.AddSingleton<IDiscountPolicy, SilverDiscount>();
builder.Services.AddSingleton<IDiscountPolicy, GoldDiscount>();
```

📌 **`IEnumerable<TService>` inject করা** — DI-র সবচেয়ে কম-ব্যবহৃত অথচ সবচেয়ে শক্তিশালী প্যাটার্ন। রেজিস্টার করা সব implementation একসাথে পাওয়া যায়।

### সমাধান ২: Keyed services (.NET 8+)

```csharp
builder.Services.AddKeyedSingleton<IDiscountPolicy, GoldDiscount>("Gold");

public sealed class Handler([FromKeyedServices("Gold")] IDiscountPolicy gold) { }

// অথবা runtime-এ:
var policy = serviceProvider.GetKeyedService<IDiscountPolicy>(tier);
```

### সমাধান ৩: Closed hierarchy হলে pattern matching ঠিক আছে

```csharp
public abstract record Shape;
public sealed record Circle(double R) : Shape;
public sealed record Rect(double W, double H) : Shape;

public static double Area(Shape s) => s switch
{
    Circle c => Math.PI * c.R * c.R,
    Rect r   => r.W * r.H,
    _        => throw new NotSupportedException(s.GetType().Name)
};
```

📌 **কখন কোনটা:**

| পরিস্থিতি | ব্যবহার করুন |
|---|---|
| নতুন *ধরন* প্রায়ই যোগ হবে | Polymorphism / Strategy |
| নতুন *অপারেশন* প্রায়ই যোগ হবে, ধরন স্থির | Pattern matching |
| ধরনগুলো আলাদা module/assembly থেকে আসে | Polymorphism + DI |
| ধরনগুলো একই ফাইলে, বন্ধ সেট | `sealed record` + switch |

এটাকে বলে **Expression Problem** — কোন অক্ষে extensibility চান সেই অনুযায়ী টুল বাছুন।

---

## ৩.৭ SOLID — বাস্তব প্রয়োগ

### S — Single Responsibility

> "একটা class বদলানোর কারণ একটাই থাকবে।"

```csharp
⛔ class UserService
   {
       public void Register(...)  { /* validate + hash + save + email + log + audit */ }
   }
```
```csharp
✅ class UserRegistrationService(
       IUserValidator validator,
       IPasswordHasher hasher,
       IUserRepository repo,
       IEmailSender email)
   {
       public async Task<Result> RegisterAsync(RegisterRequest r, CancellationToken ct)
       {
           var validation = validator.Validate(r);
           if (!validation.IsValid) return Result.Fail(validation.Errors);

           var user = User.Create(r.Email, hasher.Hash(r.Password));
           await repo.AddAsync(user, ct);
           await email.SendWelcomeAsync(user.Email, ct);
           return Result.Ok();
       }
   }
```

⚠️ **অতিরিক্ত করবেন না।** ২০টা এক-method class বানিয়ে ফেললে কোড পড়া অসম্ভব হয়। "একটা কারণ" মানে **একটা stakeholder/একটা পরিবর্তনের উৎস**, একটা লাইন না।

### O — Open/Closed

> "এক্সটেনশনের জন্য খোলা, পরিবর্তনের জন্য বন্ধ।"

উপরের `IDiscountPolicy` উদাহরণই এটা — নতুন tier যোগ করতে পুরোনো কোড ছুঁতে হয়নি।

### L — Liskov Substitution

উপরে Rectangle/Square দেখেছেন। বাস্তব লঙ্ঘন:

```csharp
⛔ public class ReadOnlyList<T> : List<T>
   {
       public new void Add(T item) => throw new NotSupportedException();
   }
   // যে কোড List<T> আশা করে সে Add করলে crash করবে
```

### I — Interface Segregation

```csharp
⛔ public interface IRepository<T>
   {
       Task<T?> GetAsync(Guid id);
       Task<IReadOnlyList<T>> GetAllAsync();
       Task AddAsync(T e);
       Task UpdateAsync(T e);
       Task DeleteAsync(Guid id);
       Task<int> CountAsync();
       IQueryable<T> Query();
       Task BulkInsertAsync(IEnumerable<T> items);
       // read-only ভোক্তাকেও এই সব implement/mock করতে হয়
   }
```
```csharp
✅ public interface IReadRepository<T>
   {
       Task<T?> GetAsync(Guid id, CancellationToken ct);
       Task<IReadOnlyList<T>> ListAsync(ISpecification<T> spec, CancellationToken ct);
   }

   public interface IWriteRepository<T>
   {
       Task AddAsync(T entity, CancellationToken ct);
       Task RemoveAsync(T entity, CancellationToken ct);
   }
```

### D — Dependency Inversion

> "উচ্চ-স্তরের module নিম্ন-স্তরের module-এর উপর নির্ভর করবে না; দুজনেই abstraction-এর উপর নির্ভর করবে।"

```
⛔ Application → EF Core DbContext
✅ Application → IOrderRepository ← Infrastructure (EfOrderRepository)
```

📌 **সূক্ষ্ম কিন্তু গুরুত্বপূর্ণ:** interface-টা **যে ব্যবহার করে তার layer-এ** থাকবে, যে implement করে তার layer-এ না। `IOrderRepository` থাকবে Application project-এ, `EfOrderRepository` থাকবে Infrastructure-এ। এটাই dependency-র তীর উল্টে দেয়।

---

## ৩.৮ ⚠️ সাধারণ ভুল ও সমাধান

### ভুল ১: Interface ব্যবহার করে DI-কে test-এর অজুহাতে over-abstract করা

```csharp
⛔ public interface IUserMapper { UserDto Map(User u); }
   // একটাই implementation, কখনো বদলাবে না, mock করারও দরকার নেই
```
Abstraction-এর খরচ আছে (নেভিগেশন, ফাইল সংখ্যা)। **দ্বিতীয় implementation বা mock-এর বাস্তব প্রয়োজন না থাকলে interface বানাবেন না।**

### ভুল ২: Anemic domain model

```csharp
⛔ class Order { public decimal Total { get; set; } public string Status { get; set; } }
   class OrderService { public void Ship(Order o) { o.Status = "Shipped"; } }
```
সব logic service-এ, entity কেবল ডেটার ব্যাগ। ফলে একই নিয়ম ৫ জায়গায় লেখা হয়। **নিয়ম যেখানকার ডেটা, সেখানেই রাখুন।**

### ভুল ৩: `protected` field

```csharp
⛔ protected List<Item> Items;      // derived class যা খুশি করতে পারে
✅ protected IReadOnlyList<Item> Items => _items;
```

### ভুল ৪: Static দিয়ে state রাখা

```csharp
⛔ public static class Cache { public static Dictionary<string,object> Data = new(); }
```
Thread-unsafe, test-এ leak করে, DI-তে replace করা যায় না। ✅ `IMemoryCache` inject করুন।

### ভুল ৫: God interface

```csharp
⛔ public interface IApplicationService { /* ৪০টা method */ }
```
বিভক্ত করুন ব্যবহারকারীর প্রয়োজন অনুযায়ী (ISP)।

### ভুল ৬: `virtual` সবকিছুতে "just in case"

প্রতিটা `virtual` = একটা extensibility চুক্তি যা আপনাকে চিরকাল রক্ষা করতে হবে, এবং JIT-এর optimization বন্ধ করে। **প্রয়োজন প্রমাণিত হলে তবেই `virtual`।**

---

## ৩.৯ 🔧 সমস্যা সমাধান টেবিল

| লক্ষণ | কারণ | সমাধান |
|---|---|---|
| একটা feature যোগ করতে ১০ ফাইল বদলাতে হয় | Open/Closed লঙ্ঘন; type-এর উপর switch | Strategy + DI |
| Base class বদলালে ৩০টা test ভাঙে | Fragile base class | Composition-এ রূপান্তর |
| `NullReferenceException` constructor-এ | Base constructor থেকে virtual call | Virtual call constructor থেকে সরান; factory method ব্যবহার করুন |
| Mock লিখতে ২০ লাইন লাগে | Interface অতিরিক্ত বড় (ISP) | Interface ভাগ করুন |
| Entity-তে কোনো method নেই, সব service-এ | Anemic model | ব্যবসায়িক নিয়ম entity-তে সরান |
| একই validation ৫ জায়গায় | Encapsulation নেই | Constructor/factory-তে invariant enforce করুন |
| Test-এ ফলাফল অন্য test-এর উপর নির্ভর করে | Static mutable state | DI + scoped/singleton service |
| Derived class-এ `new` keyword ব্যবহার হচ্ছে | LSP লঙ্ঘনের লক্ষণ | `override` করুন, নাহলে inheritance ভুল |
| Interface-এ `IQueryable` ফিরছে, mock কঠিন | Abstraction leak | Specification প্যাটার্ন বা concrete return type |
| Circular dependency (A→B→A) | দায়িত্ব ভুল জায়গায় | তৃতীয় abstraction বের করুন, বা event ব্যবহার করুন |

---

## ৩.১০ 📌 প্রশ্নোত্তর

### 🟢 L1

**প্র ১: OOP-র চারটি স্তম্ভ কী?**
Encapsulation, Abstraction, Inheritance, Polymorphism।

**প্র ২: `abstract class` আর `interface`-এর পার্থক্য?**
`abstract class` — state (field) রাখতে পারে, constructor থাকে, implementation দিতে পারে; একটাই inherit করা যায়। `interface` — চুক্তি; একাধিক implement করা যায়; state রাখতে পারে না।

**প্র ৩: `virtual`, `override`, `new` — পার্থক্য?**
`virtual` — base-এ ঘোষণা যে derived এটা বদলাতে পারবে। `override` — derived-এ প্রকৃত polymorphic প্রতিস্থাপন। `new` — নাম ঢেকে দেওয়া (shadowing), polymorphic **না** — base reference দিয়ে কল করলে base-এরটাই চলবে। ⚠️ `new` প্রায় সবসময় একটা ডিজাইন ভুলের লক্ষণ।

**প্র ৪: `sealed` কী করে?**
Class-কে inherit করা বন্ধ করে (বা `sealed override` দিয়ে আর override করা বন্ধ করে)।

**প্র ৫: Method overloading আর overriding-এর পার্থক্য?**
Overloading — একই নাম, ভিন্ন parameter; compile-time-এ ঠিক হয় (static polymorphism)। Overriding — derived class-এ base-এর virtual method প্রতিস্থাপন; runtime-এ ঠিক হয় (dynamic polymorphism)।

**প্র ৬: `static` class কখন ব্যবহার করবেন?**
যখন কোনো state নেই এবং পুরোপুরি pure function — যেমন `Math`, extension method container। State থাকলে কখনোই না।

### 🟡 L2

**প্র ৭: Inheritance-এর বদলে composition কেন?**
Inheritance compile-time-এ স্থির, একটাই base পাওয়া যায়, এবং base-derived coupling সবচেয়ে শক্ত। Composition runtime-এ বদলানো যায়, একাধিক আচরণ একসাথে যোগ করা যায়, এবং প্রতিটা অংশ আলাদাভাবে test করা যায়।

**প্র ৮: Liskov লঙ্ঘন কীভাবে চিনবেন?**
লক্ষণ: derived class-এ কোনো method `NotSupportedException` ছুঁড়ছে; derived-এ precondition কড়া হয়েছে বা postcondition দুর্বল হয়েছে; কলিং কোডে `if (x is Derived)` লিখতে হচ্ছে।

**প্র ৯: Default interface method কখন ব্যবহার করবেন?**
মূলত একটাই বৈধ কারণ — প্রকাশিত interface-এ breaking change ছাড়া নতুন member যোগ করা। সাধারণ কোড শেয়ারের জন্য abstract base class বা helper ব্যবহার করুন।

**প্র ১০: Interface-এ কি constructor থাকতে পারে?**
Instance constructor না। তবে C# 11+ এ `static abstract` member থাকতে পারে, যার মধ্যে static factory (`static abstract T Create()`) রাখা যায় — generic কোডে এটাই constructor-এর বিকল্প।

**প্র ১১: DIP আর DI — এক জিনিস?**
না। DIP একটা ডিজাইন নীতি (abstraction-এর উপর নির্ভর করো)। DI একটা কৌশল (dependency বাইরে থেকে সরবরাহ করা)। DI ছাড়াও DIP মানা যায় (service locator, factory), আবার DI ব্যবহার করেও DIP ভাঙা যায় (concrete class inject করলে)।

**প্র ১২: `IEnumerable<IService>` inject করলে কী পাবেন?**
ওই interface-এর জন্য রেজিস্টার করা **সব** implementation, রেজিস্ট্রেশনের ক্রমে। Strategy, pipeline, validator chain — সবের ভিত্তি।

**প্র ১৩: Composition over inheritance মানে কি inheritance কখনো ব্যবহার করব না?**
না। বৈধ ব্যবহার আছে: framework-এর base class (`ControllerBase`, `DbContext`), সত্যিকারের বন্ধ শ্রেণিবিন্যাস (`Exception` hierarchy), template method যেখানে ধাপগুলো সত্যিই স্থির। নিয়ম হলো — **ডিফল্ট composition, প্রমাণ থাকলে inheritance।**

### 🟠 L3

**প্র ১৪: Base constructor থেকে virtual method কল করা কেন বিপজ্জনক?**
C#-এ construction order: derived field initializer → base constructor → derived constructor body। তাই base constructor যখন virtual method কল করে, derived-এর override চলে কিন্তু derived-এর constructor body **এখনো চলেনি** — ফলে সেখানে সেট হওয়া field গুলো তখনো `null`/`default`। (⚠️ C++ এ উল্টো নিয়ম — সেখানে base-এর version চলে। ভাষা বদলালে সাবধান।)

**প্র ১৫: `abstract` method-এর সাথে `virtual` method-এর runtime পার্থক্য?**
দুটোই vtable-এর মাধ্যমে dispatch হয়। পার্থক্য শুধু compile-time নিয়মে: `abstract` এর কোনো implementation নেই, derived-কে অবশ্যই দিতে হবে; `virtual`-এর ডিফল্ট implementation আছে।

**প্র ১৬: Interface dispatch কি virtual dispatch-এর চেয়ে ধীর?**
হ্যাঁ, সাধারণত। Virtual call — vtable-এ একটা fixed slot lookup। Interface call — interface dispatch stub / IDispatchMap লাগে, কারণ একটা class একাধিক interface implement করে থাকতে পারে। তবে .NET-এ Dynamic PGO এবং guarded devirtualization প্রায়ই এটা inline করে ফেলে, তাই hot path না হলে চিন্তার কিছু নেই। **পরিমাপ করে তবেই optimize করুন।**

**প্র ১৭: `sealed` কীভাবে performance বাড়ায়?**
JIT জানে এই type-এর কোনো derived নেই, তাই virtual call গুলো সরাসরি static call-এ পরিণত করতে পারে (devirtualization), এবং তারপর inline করতে পারে। `is`/cast check-ও সরল হয়।

**প্র ১৮: Expression Problem কী?**
একটা সিস্টেমে দুই অক্ষে বৃদ্ধি হতে পারে — নতুন *type* যোগ করা, বা নতুন *operation* যোগ করা। OOP (polymorphism) নতুন type সহজ করে, নতুন operation কঠিন (সব class বদলাতে হয়)। Functional (pattern matching) উল্টো। কোন অক্ষে বেশি পরিবর্তন হবে সেটা দেখে টুল বাছুন — এটাই বাস্তব সিদ্ধান্ত।

**প্র ১৯: Template Method প্যাটার্ন কি এখনো প্রাসঙ্গিক?**
সীমিতভাবে। বেশিরভাগ ক্ষেত্রে একই জিনিস delegate বা strategy দিয়ে করা যায়, এবং সেটা inheritance-এর coupling ছাড়াই:
```csharp
// Template method-এর বদলে:
public async Task<T> ExecuteAsync<T>(Func<Task<T>> work, Func<Exception, T>? onError = null)
```

**প্র ২০: Composition-এ যদি ১০টা dependency লাগে, সেটা কি ভালো?**
না — এটা SRP লঙ্ঘনের একটা শক্তিশালী সংকেত। ৪-৫টার বেশি dependency মানে class-টা অনেক বেশি কাজ করছে। সমাধান: সম্পর্কিত dependency গুলোকে একটা উচ্চ-স্তরের abstraction-এ মোড়ান (facade), বা class-টা ভাগ করুন।

### 🔴 L4

**প্র ২১: একটা প্লাগইন-ভিত্তিক সিস্টেমে extensibility কীভাবে ডিজাইন করবেন?**
```csharp
// ১. Core-এ শুধু contract
public interface IReportPlugin
{
    string Key { get; }
    Task<ReportResult> RunAsync(ReportContext ctx, CancellationToken ct);
}

// ২. Discovery — assembly scan বা DI registration
builder.Services.Scan(s => s.FromAssembliesOf(typeof(IReportPlugin))
    .AddClasses(c => c.AssignableTo<IReportPlugin>())
    .AsImplementedInterfaces().WithSingletonLifetime());

// ৩. Isolation — প্রতিটা plugin আলাদা AssemblyLoadContext-এ
//    যদি version conflict বা unload দরকার হয়
```
মূল সিদ্ধান্তগুলো: contract কতটা সংকীর্ণ রাখবেন (যত সংকীর্ণ তত ভালো), plugin failure পুরো সিস্টেম ফেলবে কিনা (না — try/catch + circuit breaker), এবং versioning কৌশল (default interface method দিয়ে backward-compatible যোগ)।

**প্র ২২: Legacy কোডে একটা ৩০০০-লাইনের God class কীভাবে ভাঙবেন?**
1. **প্রথমে characterization test লিখুন** — বর্তমান আচরণ যাই হোক, সেটা লক করুন
2. Field ব্যবহারের গুচ্ছ খুঁজুন — কোন method গুলো কোন field একসাথে ব্যবহার করে (এগুলোই আলাদা class-এর প্রার্থী)
3. **Extract class** ধাপে ধাপে — একবারে একটা, প্রতিবার test চালিয়ে
4. প্রথমে composition দিয়ে delegate করুন (God class ভেতরে নতুন class-কে কল করবে) — কলার কোড বদলাতে হবে না
5. তারপর কলারদের ধাপে ধাপে সরাসরি নতুন class-এ সরান
6. শেষে God class মুছুন
**কখনো "সব একসাথে rewrite" করবেন না।**

**প্র ২৩: একটা library-র public API-তে কী কী inheritance-সংক্রান্ত সিদ্ধান্ত চিরস্থায়ী?**
প্রতিটা `public`/`protected virtual` member একটা চিরস্থায়ী চুক্তি। একবার প্রকাশ করলে:
- `virtual` সরানো = breaking change
- `abstract` যোগ করা = breaking change
- `protected` member-এর semantics বদলানো = breaking change
তাই: `sealed` দিয়ে শুরু করুন, `internal` দিয়ে শুরু করুন। খোলা সহজ, বন্ধ করা অসম্ভব। এটাকে বলে **"design for inheritance or prohibit it"** (Effective Java-র নীতি, C#-এও সমানভাবে প্রযোজ্য)।

**প্র ২৪: Domain model-এ inheritance ব্যবহার করলে ORM-এ কী সমস্যা হয়?**
EF Core তিনটে কৌশল দেয় — TPH (এক টেবিল, discriminator কলাম; দ্রুত কিন্তু nullable কলামের বন্যা), TPT (প্রতি type-এ টেবিল; normalize কিন্তু প্রতিটা query-তে JOIN), TPC (প্রতি concrete type-এ টেবিল; query দ্রুত কিন্তু polymorphic query-তে UNION)। বাস্তবে TPH ডিফল্ট এবং সাধারণত সঠিক। কিন্তু গভীর hierarchy হলে **তার আগে প্রশ্ন করুন — এখানে inheritance-ই কি দরকার, নাকি একটা `Type` enum + composition যথেষ্ট?** বেশিরভাগ ক্ষেত্রে দ্বিতীয়টা।

---

## ৩.১১ নিজে করুন

1. আপনার কোডবেসের একটা `if/else` বা `switch` চেইন খুঁজে বের করুন যা type/status-এর উপর ভিত্তি করে। সেটাকে strategy + DI দিয়ে রূপান্তর করুন।
2. একটা `Order` class লিখুন যেখানে invalid state তৈরি করা **অসম্ভব** — সব setter private, সব পরিবর্তন method-এর মাধ্যমে, প্রতিটা method-এ guard।
3. Base constructor থেকে virtual call-এর bug-টা নিজে reproduce করুন। `NullReferenceException` দেখুন।
4. `IRepository<T>` জাতীয় একটা বড় interface নিয়ে ISP অনুযায়ী ভাগ করুন। Mock লিখতে কত লাইন কমল মাপুন।
5. একটা class `sealed` করে BenchmarkDotNet দিয়ে virtual method call-এর গতি তুলনা করুন।
6. `IEnumerable<IValidator>` inject করে একটা validation pipeline লিখুন — নতুন validator যোগ করা মানে শুধু একটা class + একটা DI লাইন।

---

## ৩.১২ এক নজরে

```
ডিফল্ট সিদ্ধান্ত:
  class → sealed
  field → private readonly
  setter → private / init
  dependency → constructor inject
  আচরণ শেয়ার → composition
  চুক্তি শেয়ার → interface
  type-এর উপর if/else → strategy + DI
  inheritance → শুধু প্রমাণ থাকলে
```

| নীতি | এক বাক্যে |
|---|---|
| S | একটা class বদলানোর কারণ একটাই |
| O | নতুন আচরণ যোগ করতে পুরোনো কোড ছোঁয়া লাগবে না |
| L | Derived-কে base-এর জায়গায় বসালে কিছু ভাঙবে না |
| I | ভোক্তা যা ব্যবহার করে না তা implement করতে বাধ্য হবে না |
| D | দুই পক্ষই abstraction-এর উপর নির্ভর করবে, interface থাকবে ভোক্তার layer-এ |

---

**পূর্ববর্তী:** [অধ্যায় ০২](02-csharp-type-system.md) · **পরবর্তী:** [অধ্যায় ০৪ — Collections ও LINQ](04-collections-linq.md)
