# অধ্যায় ০৪ — Collections ও LINQ: deferred execution থেকে custom operator

> LINQ লেখা সহজ, LINQ **বোঝা** কঠিন। এই অধ্যায়ের পর আপনি জানবেন কোন লাইনে কখন ডেটাবেস হিট হচ্ছে, কোথায় memory allocate হচ্ছে, আর কেন একই query দুবার চালালে দুই ফল আসতে পারে।

---

## ৪.১ কেন দরকার

```csharp
// এই তিনটে লাইনের মধ্যে কোনটা ডেটাবেসে যায়?
var q = db.Orders.Where(o => o.Total > 1000);      // (১)
var c = q.Count();                                  // (২)
foreach (var o in q) { }                            // (৩)

// এই কোডটা কেন ১০০০ বার ডেটাবেস হিট করে?
foreach (var order in db.Orders.ToList())
    Console.WriteLine(order.Customer.Name);

// এই দুটোর পার্থক্য কী?
list.Where(x => x.IsActive).First()
list.First(x => x.IsActive)
```

উত্তর না জানলে আপনার অ্যাপ ধীর হবে এবং কেন ধীর সেটাও ধরতে পারবেন না।

---

## ৪.২ ভিত্তি — Collection পরিবার

```
IEnumerable<T>              ← শুধু সামনে হাঁটা যায়
    │
    ├── ICollection<T>      ← Count, Add, Remove, Contains
    │       │
    │       ├── IList<T>    ← index দিয়ে অ্যাক্সেস
    │       │     └── List<T>, T[]
    │       │
    │       ├── ISet<T>
    │       │     └── HashSet<T>, SortedSet<T>
    │       │
    │       └── IDictionary<TKey,TValue>
    │             └── Dictionary<K,V>, SortedDictionary<K,V>
    │
    └── IAsyncEnumerable<T> ← await foreach
```

### কোনটা কখন — সিদ্ধান্ত টেবিল

| দরকার | ব্যবহার করুন | Lookup | Insert | Memory |
|---|---|---|---|---|
| ক্রম রাখা, index দিয়ে পড়া | `List<T>` | O(n) | O(1)* | কম |
| Key দিয়ে দ্রুত খোঁজা | `Dictionary<K,V>` | O(1) | O(1)* | বেশি |
| অনন্য মান, দ্রুত `Contains` | `HashSet<T>` | O(1) | O(1)* | মাঝারি |
| সবসময় sorted | `SortedDictionary<K,V>` | O(log n) | O(log n) | মাঝারি |
| দুই প্রান্তে যোগ/অপসারণ | `LinkedList<T>` | O(n) | O(1) | বেশি |
| FIFO | `Queue<T>` | — | O(1) | কম |
| LIFO | `Stack<T>` | — | O(1) | কম |
| একাধিক thread | `ConcurrentDictionary<K,V>` | O(1) | O(1) | বেশি |
| অপরিবর্তনীয়, শেয়ার করা | `FrozenDictionary<K,V>` 🚀 | O(1) সবচেয়ে দ্রুত | তৈরি হলে আর না | কম |
| আকার আগে থেকে জানা, ছোট | `T[]` | O(n) | — | সবচেয়ে কম |

\* amortized — resize-এর সময় O(n)

### 🚀 `FrozenDictionary` / `FrozenSet` (.NET 8+)

একবার তৈরি হয়ে আর কখনো বদলাবে না, কিন্তু লক্ষ লক্ষ বার পড়া হবে — যেমন কোনো config lookup, route table, enum map:

```csharp
private static readonly FrozenDictionary<string, Currency> Currencies =
    new Dictionary<string, Currency>
    {
        ["BDT"] = Currency.Bdt,
        ["USD"] = Currency.Usd,
    }.ToFrozenDictionary(StringComparer.OrdinalIgnoreCase);
```

তৈরি হতে সময় বেশি লাগে (optimize করে), কিন্তু read `Dictionary`-র চেয়েও দ্রুত। **Static readonly lookup table-এ সবসময় এটা।**

### ⚠️ Capacity — নীরব performance killer

```csharp
⛔ var list = new List<int>();
   for (int i = 0; i < 100_000; i++) list.Add(i);
   // ভেতরে ১৭ বার array পুনর্বরাদ্দ + কপি হয়েছে
   // মোট প্রায় ২৬২,০০০ element কপি!

✅ var list = new List<int>(100_000);   // এক বারই বরাদ্দ
```

`List<T>` ভরে গেলে দ্বিগুণ আকারের নতুন array বানিয়ে সব কপি করে। আকার জানা থাকলে **সবসময়** capacity দিন। `Dictionary`, `HashSet`, `StringBuilder` — সবার জন্য একই কথা।

### Collection expression 🚀 (C# 12+)

```csharp
int[] a = [1, 2, 3];
List<int> b = [1, 2, 3];
Span<int> c = [1, 2, 3];
int[] combined = [.. a, .. b, 99];      // spread operator
ReadOnlySpan<char> empty = [];
```

Compiler সবচেয়ে দক্ষ উপায় বেছে নেয় — অনেক ক্ষেত্রে `new List<int> { ... }`-এর চেয়ে কম allocation।

---

## ৪.৩ LINQ-এর দুই জগৎ

```
LINQ to Objects              LINQ to Entities (EF Core)
IEnumerable<T>               IQueryable<T>
Func<T, bool>                Expression<Func<T, bool>>
মেমরিতে delegate চলে         Expression tree → SQL-এ অনুবাদ
```

**এই পার্থক্যটাই সবচেয়ে গুরুত্বপূর্ণ:**

```csharp
// IQueryable — SQL-এ অনুবাদ হবে
IQueryable<Order> q1 = db.Orders.Where(o => o.Total > 1000);
// SQL: SELECT * FROM Orders WHERE Total > 1000

// IEnumerable-এ ফেলে দিলেন — এখন সব মেমরিতে!
IEnumerable<Order> q2 = db.Orders.AsEnumerable().Where(o => o.Total > 1000);
// SQL: SELECT * FROM Orders          ← পুরো টেবিল টেনে আনল!
// তারপর মেমরিতে filter
```

⚠️ **`AsEnumerable()`, `ToList()`, `ToArray()`, `AsList()` — এগুলোর পরে যা লিখবেন সব মেমরিতে চলবে।** একটা `ToList()` ভুল জায়গায় বসালে ১ কোটি row মেমরিতে চলে আসতে পারে।

### Repository থেকে কী return করবেন

```csharp
⛔ IEnumerable<Order> GetOrders();
   // কলার Where লিখলে সেটা মেমরিতে হবে — কিন্তু সে জানবে না

⛔ IQueryable<Order> GetOrders();
   // Abstraction leak — কলার DbContext dispose হওয়ার পর enumerate করলে crash

✅ Task<IReadOnlyList<Order>> GetOrdersAsync(OrderFilter filter, CancellationToken ct);
   // স্পষ্ট: এটা materialized, filter ভেতরে SQL-এ হয়েছে
```

---

## ৪.৪ Deferred execution — LINQ-এর হৃদয়

```csharp
var numbers = new List<int> { 1, 2, 3 };

var query = numbers.Where(n => n > 1);   // ← এখানে কিছুই হয়নি!

numbers.Add(4);                           // source বদলালাম

foreach (var n in query)
    Console.Write(n);                     // 2 3 4  ← এখন চলল, নতুন item সহ!
```

### কোনটা deferred, কোনটা immediate

| Deferred (lazy) | Immediate (eager) |
|---|---|
| `Where`, `Select`, `SelectMany` | `ToList`, `ToArray`, `ToDictionary`, `ToHashSet` |
| `OrderBy`, `ThenBy` | `Count`, `Sum`, `Min`, `Max`, `Average` |
| `Take`, `Skip`, `TakeWhile` | `First`, `FirstOrDefault`, `Single`, `Last` |
| `Distinct`, `Union`, `Intersect`, `Except` | `Any`, `All`, `Contains` |
| `GroupBy`\*, `Join`, `Zip`, `Chunk` | `Aggregate`, `ElementAt` |
| `Cast`, `OfType`, `Reverse`, `DefaultIfEmpty` | `foreach` (implicit) |

\* `GroupBy` deferred, কিন্তু চালু হলে **পুরো source মেমরিতে buffer করে** — কারণ group বানাতে সব দেখা লাগে।

### ⚠️ ফাঁদ ১: একই query বারবার চালানো

```csharp
⛔ var expensive = db.Orders.Where(o => o.Total > 1000);   // IQueryable
   Console.WriteLine(expensive.Count());     // DB hit ১
   foreach (var o in expensive) { }          // DB hit ২
   var first = expensive.First();            // DB hit ৩

✅ var results = await db.Orders.Where(o => o.Total > 1000).ToListAsync(ct);
   Console.WriteLine(results.Count);         // মেমরি
   foreach (var o in results) { }            // মেমরি
```

### ⚠️ ফাঁদ ২: Closure ধরা variable বদলে গেছে

```csharp
⛔ var queries = new List<IEnumerable<int>>();
   for (int i = 0; i < 3; i++)
       queries.Add(numbers.Where(n => n > i));   // i ধরা হলো, কপি না

   // loop শেষে i == 3
   foreach (var q in queries) Console.WriteLine(q.Count());
   // তিনটাই একই ফল — কারণ তিনটাই i == 3 দেখছে

✅ for (int i = 0; i < 3; i++)
   {
       int local = i;                            // প্রতি iteration-এ নতুন
       queries.Add(numbers.Where(n => n > local));
   }
```
📌 `foreach`-এ C# 5 থেকে variable প্রতি iteration-এ নতুন হয়, কিন্তু `for`-এ এখনো না।

### ⚠️ ফাঁদ ৩: Disposed context

```csharp
⛔ IEnumerable<Order> GetOrders()
   {
       using var db = new AppDbContext();
       return db.Orders.Where(o => o.IsActive);   // deferred!
   }                                               // db এখানে dispose

   foreach (var o in GetOrders())                  // 💥 ObjectDisposedException
```

---

## ৪.৫ প্রধান operator গুলো — বাস্তব ব্যবহারসহ

### Projection

```csharp
// Select — একটা থেকে একটা
var names = orders.Select(o => o.CustomerName);

// SelectMany — নেস্টেড collection সমতল করা
var allLines = orders.SelectMany(o => o.Lines);
var withParent = orders.SelectMany(o => o.Lines, (o, l) => new { o.Id, l.Product });

// index সহ
var indexed = orders.Select((o, i) => new { Index = i, Order = o });

// 🚀 .NET 9+ : Index() — index সহ tuple
foreach (var (index, order) in orders.Index())
    Console.WriteLine($"{index}: {order.Id}");
```

### Filtering

```csharp
items.Where(x => x.IsActive)
items.OfType<Doctor>()                      // টাইপ অনুযায়ী, null বাদ
items.Distinct()
items.DistinctBy(x => x.Email)              // .NET 6+ — key অনুযায়ী
items.Except(excluded)
items.Intersect(other)
```

### Ordering

```csharp
orders.OrderBy(o => o.Date).ThenByDescending(o => o.Total)
orders.OrderBy(o => o.Name, StringComparer.OrdinalIgnoreCase)
orders.OrderDescending()                    // .NET 7+
```

⚠️ `OrderBy` **stable sort** — সমান key-র মধ্যে মূল ক্রম বজায় থাকে। কিন্তু `List<T>.Sort()` unstable। এই পার্থক্য UI-তে দৃশ্যমান bug তৈরি করে।

### Grouping ও Aggregation

```csharp
var byStatus = orders
    .GroupBy(o => o.Status)
    .Select(g => new
    {
        Status = g.Key,
        Count  = g.Count(),
        Total  = g.Sum(o => o.Total),
        Latest = g.Max(o => o.Date)
    })
    .OrderByDescending(x => x.Total)
    .ToList();

// একাধিক key
var byMonth = orders.GroupBy(o => new { o.Date.Year, o.Date.Month });

// CountBy / AggregateBy 🚀 (.NET 9+) — group object তৈরি না করেই
var counts = orders.CountBy(o => o.Status);           // KeyValuePair<Status,int>
var sums   = orders.AggregateBy(o => o.Status, 0m, (acc, o) => acc + o.Total);
```

### Joining

```csharp
// Inner join
var q = from o in orders
        join c in customers on o.CustomerId equals c.Id
        select new { o.Id, c.Name };

// Left join — পুরোনো ধরন
var left = from o in orders
           join c in customers on o.CustomerId equals c.Id into gj
           from c in gj.DefaultIfEmpty()
           select new { o.Id, Name = c?.Name ?? "(নেই)" };

// 🚀 EF Core 10 — সরাসরি LeftJoin
var left2 = db.Orders.LeftJoin(
    db.Customers,
    o => o.CustomerId,
    c => c.Id,
    (o, c) => new { o.Id, Name = c != null ? c.Name : "(নেই)" });
```

### Partitioning

```csharp
items.Take(10)
items.Skip(20).Take(10)                     // পেজিং
items.Take(10..20)                          // range syntax (.NET 6+)
items.TakeLast(5)
items.TakeWhile(x => x.Score > 50)
items.Chunk(100)                            // .NET 6+ — ব্যাচে ভাগ ⭐ খুব কাজের
```

```csharp
// Chunk-এর বাস্তব ব্যবহার — bulk operation
foreach (var batch in ids.Chunk(500))
    await db.Orders.Where(o => batch.Contains(o.Id))
                   .ExecuteUpdateAsync(s => s.SetProperty(o => o.IsArchived, true), ct);
```

### Element access — ⚠️ পার্থক্যটা জানুন

| Method | খালি হলে | একাধিক হলে |
|---|---|---|
| `First()` | 💥 exception | প্রথমটা |
| `FirstOrDefault()` | `default` | প্রথমটা |
| `Single()` | 💥 exception | 💥 exception |
| `SingleOrDefault()` | `default` | 💥 exception |
| `Last()` / `LastOrDefault()` | 💥 / `default` | শেষটা |

```csharp
// ✅ Id দিয়ে খুঁজছেন, unique হওয়ার কথা → Single, কারণ একাধিক হলে সেটা bug
var user = await db.Users.SingleOrDefaultAsync(u => u.Id == id, ct);

// ✅ তালিকা থেকে প্রথমটা → First
var latest = orders.OrderByDescending(o => o.Date).FirstOrDefault();
```

⚠️ `FirstOrDefault()` value type-এ `0`/`default(struct)` দেয়, `null` না:
```csharp
var total = order.Lines.FirstOrDefault()?.Amount;   // struct হলে ?. কাজ করবে না
```
✅ `.NET 6+`: `FirstOrDefault(defaultValue)` overload আছে।

### Set ও quantifier

```csharp
items.Any()                    // ✅ Count() > 0 এর চেয়ে দ্রুত
items.Any(x => x.IsActive)
items.All(x => x.IsValid)
items.Contains(target)
items.SequenceEqual(other)
```

⚠️ **`Count() > 0` বনাম `Any()`:**
```csharp
⛔ if (db.Orders.Where(o => o.IsActive).Count() > 0)   // SQL: COUNT(*) — সব গোনে
✅ if (db.Orders.Any(o => o.IsActive))                  // SQL: EXISTS — প্রথমটা পেলেই থামে
```
`ICollection<T>`-এ `Count` property O(1), কিন্তু `Count()` **method** enumerate করতে পারে।

---

## ৪.৬ Internals — Iterator ও `yield` কীভাবে কাজ করে

```csharp
public static IEnumerable<int> Evens(IEnumerable<int> source)
{
    foreach (var n in source)
        if (n % 2 == 0)
            yield return n;
}
```

Compiler এটাকে একটা **state machine class**-এ রূপান্তর করে:

```csharp
// প্রায় এরকম কিছু generate হয়:
private sealed class EvensIterator : IEnumerable<int>, IEnumerator<int>
{
    private int _state;
    private int _current;
    private IEnumerator<int> _sourceEnumerator;

    public bool MoveNext()
    {
        switch (_state)
        {
            case 0:
                _sourceEnumerator = _source.GetEnumerator();
                _state = 1;
                goto case 1;
            case 1:
                while (_sourceEnumerator.MoveNext())
                {
                    var n = _sourceEnumerator.Current;
                    if (n % 2 == 0) { _current = n; return true; }   // ← yield এখানে
                }
                Dispose();
                return false;
        }
        return false;
    }
    public int Current => _current;
}
```

**যা শিখলেন:**
- `yield` মানে method থামে না — একটা object তৈরি হয় যা প্রতিটা `MoveNext()`-এ ওইখান থেকে চালু হয়
- এজন্যই iterator method-এর ভেতরের কোড **কল করার সময় চলে না**, enumerate করার সময় চলে

⚠️ **এর ফলাফল — argument validation দেরিতে হয়:**

```csharp
⛔ public static IEnumerable<T> Take<T>(IEnumerable<T> src, int n)
   {
       if (n < 0) throw new ArgumentOutOfRangeException();   // ← foreach-এর আগে চলবে না!
       foreach (var x in src) { if (n-- <= 0) yield break; yield return x; }
   }

✅ public static IEnumerable<T> Take<T>(IEnumerable<T> src, int n)
   {
       ArgumentOutOfRangeException.ThrowIfNegative(n);       // এখানে চলে
       return Iterator(src, n);

       static IEnumerable<T> Iterator(IEnumerable<T> src, int n)
       {
           foreach (var x in src) { if (n-- <= 0) yield break; yield return x; }
       }
   }
```
📌 **এটাই BCL-এর প্যাটার্ন** — এই কারণেই `System.Linq`-এ প্রতিটা operator-এর দুটো method আছে।

### Iterator-এর allocation খরচ

প্রতিটা LINQ operator একটা নতুন iterator object তৈরি করে:

```csharp
items.Where(...).Select(...).Take(10).ToList()
//   ↑ obj      ↑ obj       ↑ obj    + delegate গুলো
// = ৩টা iterator + ৩টা delegate + closure (যদি বাইরের variable ধরে) + result list
```

Hot path-এ (প্রতি request-এ লক্ষ বার) এটা গুরুত্বপূর্ণ। সাধারণ কোডে **নয়** — পঠনযোগ্যতা বেশি মূল্যবান।

📌 .NET 9+ এ LINQ-এ বড় optimization এসেছে — অনেক operator chain এখন fuse হয়ে যায় (`Where().Select()` একটা iterator-এ মিলে যায়), `Count()`/`ElementAt()` কিছু ক্ষেত্রে O(1) হয়ে গেছে।

---

## ৪.৭ `IAsyncEnumerable<T>` — streaming async

```csharp
public async IAsyncEnumerable<Order> StreamOrdersAsync(
    [EnumeratorCancellation] CancellationToken ct = default)
{
    await foreach (var order in db.Orders.AsAsyncEnumerable().WithCancellation(ct))
    {
        yield return order;
    }
}

// ব্যবহার
await foreach (var order in StreamOrdersAsync(ct))
    await ProcessAsync(order, ct);
```

⚠️ `[EnumeratorCancellation]` attribute না দিলে token আপনার iterator-এ পৌঁছাবে না — নীরবে cancellation কাজ করবে না।

**কখন দরকার:** ১০ লাখ row export করছেন এবং সব মেমরিতে আনা যাবে না। `ToListAsync()`-এর বদলে stream করুন।

⚠️ EF Core-এ streaming করলে **পুরো সময় DB connection খোলা থাকে**। ভেতরে ধীর কাজ (API কল, ফাইল লেখা) করলে connection pool শেষ হয়ে যাবে। তখন `Chunk`-ভিত্তিক পেজিং ভালো।

---

## ৪.৮ Custom LINQ operator লেখা

```csharp
public static class QueryExtensions
{
    /// <summary>শর্ত সত্য হলেই Where প্রয়োগ করে — dynamic filter-এ কাজের।</summary>
    public static IQueryable<T> WhereIf<T>(
        this IQueryable<T> source,
        bool condition,
        Expression<Func<T, bool>> predicate)
        => condition ? source.Where(predicate) : source;

    /// <summary>পেজিং — সবসময় OrderBy-র পরে।</summary>
    public static IQueryable<T> Page<T>(this IQueryable<T> source, int page, int size)
        => source.Skip((page - 1) * size).Take(size);

    /// <summary>প্রতি ব্যাচে একবার করে কাজ চালায়।</summary>
    public static async Task ForEachChunkAsync<T>(
        this IEnumerable<T> source, int size,
        Func<IReadOnlyList<T>, CancellationToken, Task> action,
        CancellationToken ct = default)
    {
        foreach (var chunk in source.Chunk(size))
        {
            ct.ThrowIfCancellationRequested();
            await action(chunk, ct);
        }
    }
}
```

ব্যবহারে দেখুন কত পরিষ্কার হয়:

```csharp
var results = await db.Orders
    .WhereIf(filter.Status is not null, o => o.Status == filter.Status)
    .WhereIf(filter.From is not null,   o => o.Date >= filter.From)
    .WhereIf(!string.IsNullOrWhiteSpace(filter.Search),
             o => o.CustomerName.Contains(filter.Search!))
    .OrderByDescending(o => o.Date)
    .Page(filter.Page, filter.PageSize)
    .Select(o => new OrderListItem(o.Id, o.CustomerName, o.Total, o.Status))
    .ToListAsync(ct);
```

📌 এই `WhereIf` প্যাটার্ন প্রতিটা list/search endpoint-এ ব্যবহার করুন — `if` চেইনে query বানানোর দিন শেষ।

---

## ৪.৯ ⚠️ সাধারণ ভুল ও সমাধান

### ভুল ১: N+1 query

```csharp
⛔ var orders = await db.Orders.ToListAsync(ct);
   foreach (var o in orders)
       Console.WriteLine(o.Customer.Name);    // প্রতিটায় আলাদা query!

✅ var orders = await db.Orders.Include(o => o.Customer).ToListAsync(ct);

✅✅ var data = await db.Orders
        .Select(o => new { o.Id, CustomerName = o.Customer.Name })   // projection — সবচেয়ে ভালো
        .ToListAsync(ct);
```

### ভুল ২: SQL-এ অনুবাদযোগ্য নয় এমন কোড

```csharp
⛔ db.Orders.Where(o => MyHelper.IsValid(o))       // 💥 InvalidOperationException
⛔ db.Orders.Where(o => o.Date.ToString("yyyy") == "2026")

✅ db.Orders.Where(o => o.Date.Year == 2026)
✅ db.Orders.AsEnumerable().Where(o => MyHelper.IsValid(o))   // ⚠️ শুধু ছোট ডেটায়
```

### ভুল ৩: `Select` করার আগে `ToList`

```csharp
⛔ db.Orders.ToList().Select(o => new Dto(o.Id, o.Total)).ToList();
   // পুরো entity সব কলামসহ টেনে আনল, তারপর ২টা field নিল

✅ db.Orders.Select(o => new Dto(o.Id, o.Total)).ToListAsync(ct);
   // SQL: SELECT Id, Total FROM Orders
```

### ভুল ৪: Loop-এ `Contains` চালানো

```csharp
⛔ foreach (var id in ids)                    // ids-এ ১০০০০
       if (bigList.Contains(id))              // List.Contains = O(n)
   // মোট O(n×m) — কোটি বার তুলনা

✅ var lookup = bigList.ToHashSet();          // একবার O(n)
   foreach (var id in ids)
       if (lookup.Contains(id))               // O(1)
```

### ভুল ৫: Multiple enumeration

```csharp
⛔ void Process(IEnumerable<Order> orders)
   {
       if (!orders.Any()) return;              // enumerate ১
       var total = orders.Sum(o => o.Total);   // enumerate ২
       foreach (var o in orders) { }           // enumerate ৩
   }
   // orders যদি একটা DB query বা network stream হয় — ৩ বার হিট!

✅ void Process(IReadOnlyList<Order> orders)   // signature-ই বলে দিচ্ছে materialized
```
📌 Rider/ReSharper-এর "Possible multiple enumeration" warning কখনো ignore করবেন না।

### ভুল ৬: `OrderBy` ছাড়া `Skip`/`Take`

```csharp
⛔ db.Orders.Skip(20).Take(10)   // SQL Server-এ error, অন্যত্র অনির্দিষ্ট ক্রম
✅ db.Orders.OrderBy(o => o.Id).Skip(20).Take(10)
```
⚠️ এবং OrderBy-র key **অনন্য** হতে হবে, নাহলে দুই পেজে একই row আসতে পারে। Tie-breaker হিসেবে সবসময় Id যোগ করুন:
```csharp
.OrderByDescending(o => o.Date).ThenBy(o => o.Id)
```

### ভুল ৭: `GroupBy` মেমরিতে ফিরে যাচ্ছে

```csharp
⛔ db.Orders.GroupBy(o => o.CustomerId)
           .Select(g => new { g.Key, Orders = g.ToList() })   // অনুবাদ হবে না
✅ db.Orders.GroupBy(o => o.CustomerId)
           .Select(g => new { g.Key, Count = g.Count(), Total = g.Sum(o => o.Total) })
```
SQL `GROUP BY` শুধু aggregate ফেরত দিতে পারে, পুরো row-এর তালিকা না।

---

## ৪.১০ 🔧 সমস্যা সমাধান টেবিল

| লক্ষণ | কারণ | সমাধান |
|---|---|---|
| একটা পেজ লোডে ২০০+ SQL query | N+1 | `Include` বা projection |
| `The LINQ expression could not be translated` | C# method SQL-এ অনুবাদযোগ্য না | Expression বদলান, বা `AsEnumerable()` (সাবধানে) |
| Memory হঠাৎ ১GB | `ToList()` বড় টেবিলে | Projection + পেজিং |
| Query দুবার চললে ভিন্ন ফল | Deferred execution + source বদলেছে | `ToList()` দিয়ে snapshot নিন |
| `ObjectDisposedException` foreach-এ | Context dispose-এর পর deferred query | Method-এর ভেতরেই materialize করুন |
| পেজিং-এ একই row দুই পেজে | `OrderBy` key অনন্য না | Tie-breaker (`ThenBy(x => x.Id)`) |
| `InvalidOperationException: Sequence contains more than one element` | `Single()`-এ একাধিক | ডেটা ঠিক করুন, বা `First()` যদি একাধিক বৈধ হয় |
| `Count()` খুব ধীর | পুরো টেবিল গোনা | `Any()`, বা cached count |
| Loop-এ collection বদলাচ্ছেন | `InvalidOperationException: Collection was modified` | কপি-তে iterate (`ToList()`), বা reverse `for` loop |
| `ConcurrentDictionary`-তে race | `ContainsKey` তারপর `Add` — atomic না | `TryAdd`, `GetOrAdd`, `AddOrUpdate` |
| `GroupBy` ধীর ও প্রচুর memory | Source পুরোটা buffer হচ্ছে | DB-তে aggregate করুন, বা `CountBy`/`AggregateBy` |

---

## ৪.১১ 📌 প্রশ্নোত্তর

### 🟢 L1

**প্র ১: LINQ কী?**
Language Integrated Query — collection, database, XML ইত্যাদির উপর একই syntax-এ query লেখার সুবিধা। দুই রূপ: method syntax (`.Where().Select()`) আর query syntax (`from x in y select x`)।

**প্র ২: `IEnumerable<T>` আর `List<T>`-এর পার্থক্য?**
`IEnumerable<T>` একটা interface — শুধু সামনে iterate করা যায়, `Count` নেই, index নেই। `List<T>` একটা concrete implementation — index, `Count`, `Add`, capacity সব আছে।

**প্র ৩: `First()` আর `FirstOrDefault()`-এর পার্থক্য?**
কোনো element না থাকলে `First()` exception ছুঁড়ে, `FirstOrDefault()` `default` (reference-এ `null`, int-এ `0`) দেয়।

**প্র ৪: `Any()` আর `Count() > 0` — কোনটা ভালো?**
`Any()` — প্রথম element পেলেই থামে। `Count()` সব গোনে। DB-তে `Any()` → `EXISTS`, `Count()` → `COUNT(*)`।

**প্র ৫: `Select` আর `Where`-এর পার্থক্য?**
`Where` filter করে (কম item ফেরত দেয়), `Select` রূপান্তর করে (একই সংখ্যা, ভিন্ন আকার)।

**প্র ৬: `Dictionary` কেন `List`-এর চেয়ে দ্রুত খোঁজে?**
`Dictionary` hash table ব্যবহার করে — key-র hash থেকে সরাসরি bucket-এ যায়, O(1)। `List` একটা একটা করে দেখে, O(n)।

### 🟡 L2

**প্র ৭: Deferred execution কী?**
LINQ query লেখার সময় চলে না; যখন enumerate করা হয় (foreach, ToList, Count) তখন চলে। ফলে query তৈরি আর query চালানো আলাদা সময়ে — এবং মাঝে source বদলালে ফলও বদলাবে।

**প্র ৮: `IQueryable<T>` আর `IEnumerable<T>` — কখন কী হয়?**
`IQueryable` expression tree জমা করে, provider (EF Core) সেটাকে SQL-এ অনুবাদ করে — filter DB-তে হয়। `IEnumerable` delegate নিয়ে মেমরিতে চলে। `AsEnumerable()` লেখার পরে সব মেমরিতে।

**প্র ৯: Multiple enumeration কেন সমস্যা?**
`IEnumerable<T>` যদি একটা DB query বা network stream হয়, প্রতিবার enumerate করলে আবার সেই কাজ হয়। তিনবার enumerate = তিনবার DB hit। Signature-এ `IReadOnlyList<T>` ব্যবহার করলে এটা spot করা সহজ হয়।

**প্র ১০: `yield return` কী করে?**
Compiler-কে বলে একটা state machine তৈরি করতে। প্রতিটা `MoveNext()` কলে method আগের `yield`-এর জায়গা থেকে চালু হয়। ফলে lazy, streaming, এবং অসীম sequence-ও সম্ভব।

**প্র ১১: `List<T>`-এ capacity না দিলে কী হয়?**
ভরে গেলে দ্বিগুণ আকারের নতুন array বরাদ্দ হয় এবং সব element কপি হয়। ১ লাখ item যোগ করলে প্রায় ১৭ বার resize + ২.৬ লাখ কপি।

**প্র ১২: `Single()` কখন ব্যবহার করবেন?**
যখন ব্যবসায়িকভাবে ঠিক একটাই থাকার কথা — যেমন primary key দিয়ে খোঁজা। একাধিক পেলে সেটা ডেটার bug, এবং `Single()` সেটা ধরিয়ে দেবে। তালিকা থেকে প্রথমটা নিতে `First()`।

**প্র ১৩: `HashSet<T>` কীভাবে duplicate ধরে?**
`GetHashCode()` দিয়ে bucket খুঁজে, তারপর সেই bucket-এ `Equals()` চালায়। তাই custom type-এ দুটোই সঠিকভাবে implement করা বাধ্যতামূলক (বা `record` ব্যবহার করুন)।

**প্র ১৪: `OrderBy` কি stable?**
হ্যাঁ — LINQ-এর `OrderBy` stable, সমান key-র মধ্যে মূল ক্রম থাকে। কিন্তু `List<T>.Sort()` এবং `Array.Sort()` unstable (introsort)।

### 🟠 L3

**প্র ১৫: Expression tree কী, `Func<T,bool>` থেকে কীভাবে আলাদা?**
`Func<T,bool>` একটা compiled delegate — শুধু চালানো যায়। `Expression<Func<T,bool>>` কোডের একটা **ডেটা কাঠামো** (AST) — পড়া যায়, বিশ্লেষণ করা যায়, অন্য ভাষায় (SQL) অনুবাদ করা যায়। EF Core এটাই করে।
```csharp
Expression<Func<Order,bool>> e = o => o.Total > 100;
// e.Body একটা BinaryExpression: GreaterThan(MemberAccess(o, Total), Constant(100))
```

**প্র ১৬: Iterator method-এ argument validation দেরিতে চলে কেন, সমাধান কী?**
পুরো method body state machine-এ চলে যায়, যা `MoveNext()`-এর প্রথম কলে চালু হয়। তাই কল করার সময় validation চলে না। সমাধান: validation একটা সাধারণ method-এ রাখুন যা একটা আলাদা private iterator method return করে।

**প্র ১৭: `GroupBy` deferred হলেও কেন পুরো source buffer করে?**
প্রথম group-টা সম্পূর্ণ করতেও পুরো sequence দেখতে হয় — কারণ শেষ element-টাও প্রথম group-এ পড়তে পারে। তাই `GroupBy` চালু হলেই সব পড়ে নেয়। বড় ডেটায় এটা memory সমস্যা; DB-তে aggregate করুন।

**প্র ১৮: `ConcurrentDictionary.GetOrAdd` কি thread-safe এবং factory কি একবারই চলে?**
Dictionary-র মধ্যে insert atomic — একটাই মান জিতবে। কিন্তু ⚠️ **valueFactory একাধিক thread-এ একাধিকবার চলতে পারে** (শুধু একটার ফল রাখা হয়)। Factory ব্যয়বহুল বা side-effect থাকলে `Lazy<T>` ব্যবহার করুন:
```csharp
var lazy = cache.GetOrAdd(key, k => new Lazy<T>(() => Create(k)));
var value = lazy.Value;   // factory নিশ্চিতভাবে একবার
```

**প্র ১৯: LINQ-এর allocation খরচ কীসে?**
প্রতিটা operator একটা iterator object, প্রতিটা lambda একটা delegate, বাইরের variable ধরলে একটা closure class, এবং `ToList()`-এ result array। .NET 9+ এ অনেক chain fuse হয়ে যায়, তবু hot path-এ (প্রতি request-এ লক্ষবার) হাতে-লেখা `for` loop এখনো দ্রুত। **সাধারণ কোডে LINQ-এর পঠনযোগ্যতা এই খরচের চেয়ে বেশি মূল্যবান।**

**প্র ২০: `IAsyncEnumerable<T>`-এ `[EnumeratorCancellation]` কেন লাগে?**
`await foreach` cancellation token `GetAsyncEnumerator(ct)` দিয়ে পাঠায়, method-এর parameter দিয়ে না। এই attribute compiler-কে বলে ওই token-টা আপনার parameter-এ bind করতে। না দিলে token নীরবে উপেক্ষিত হয়।

**প্র ২১: `FrozenDictionary` কীভাবে সাধারণ `Dictionary`-র চেয়ে দ্রুত?**
তৈরির সময় key-গুলো বিশ্লেষণ করে সবচেয়ে উপযুক্ত কৌশল বেছে নেয় — যেমন সব key যদি ভিন্ন দৈর্ঘ্যের হয় তাহলে শুধু দৈর্ঘ্য দিয়েই আলাদা করা, বা perfect hash তৈরি করা। বদলে তৈরি খরচ বেশি এবং কোনো mutation নেই। Static lookup table-এর আদর্শ।

### 🔴 L4

**প্র ২২: একটা list/search API-র query layer কীভাবে ডিজাইন করবেন যাতে filter যোগ করা সস্তা হয়?**
```csharp
public sealed record OrderFilter(
    OrderStatus? Status, DateOnly? From, DateOnly? To,
    string? Search, int Page = 1, int PageSize = 25,
    string SortBy = "date", bool Desc = true);

public async Task<PagedResult<OrderListItem>> ListAsync(OrderFilter f, CancellationToken ct)
{
    var query = db.Orders.AsNoTracking()
        .WhereIf(f.Status is not null, o => o.Status == f.Status)
        .WhereIf(f.From   is not null, o => o.Date >= f.From)
        .WhereIf(f.To     is not null, o => o.Date <= f.To)
        .WhereIf(!string.IsNullOrWhiteSpace(f.Search),
                 o => EF.Functions.Like(o.CustomerName, $"%{f.Search}%"));

    var total = await query.CountAsync(ct);          // filter প্রয়োগের পরে গোনা

    var items = await query
        .ApplySort(f.SortBy, f.Desc)                 // whitelist-ভিত্তিক, string interpolation না
        .ThenBy(o => o.Id)                           // deterministic tie-breaker
        .Page(f.Page, f.PageSize)
        .Select(o => new OrderListItem(o.Id, o.CustomerName, o.Total, o.Status))
        .ToListAsync(ct);

    return new PagedResult<OrderListItem>(items, total, f.Page, f.PageSize);
}
```
মূল সিদ্ধান্তগুলো: `AsNoTracking` (read-only), projection (কম কলাম), whitelist sorting (SQL injection রোধ), tie-breaker (stable পেজিং), এবং count আলাদা query (দুটোই একই filter-এ)।

**প্র ২৩: ১ কোটি row export করতে হবে। কৌশল কী?**
1. ❌ `ToListAsync()` — OOM
2. ⚠️ `IAsyncEnumerable` streaming — কাজ করে, কিন্তু পুরো সময় DB connection ধরে রাখে
3. ✅ **Keyset (seek) পেজিং + chunk** — সবচেয়ে নিরাপদ:
```csharp
Guid? lastId = null;
while (true)
{
    var batch = await db.Orders.AsNoTracking()
        .Where(o => lastId == null || o.Id > lastId)
        .OrderBy(o => o.Id)
        .Take(5000)
        .Select(o => new ExportRow(...))
        .ToListAsync(ct);

    if (batch.Count == 0) break;
    await writer.WriteAsync(batch, ct);      // connection ততক্ষণে ছাড়া
    lastId = batch[^1].Id;
}
```
⚠️ **`Skip(n).Take(n)` দিয়ে ১ কোটি row ঘোরাবেন না** — শেষ পেজে ডেটাবেসকে ১ কোটি row স্ক্যান করতে হয় (O(n²) মোট)। Keyset পেজিং সবসময় index seek।

**প্র ২৪: Dynamic filter (ব্যবহারকারী runtime-এ কলাম বাছে) নিরাপদে কীভাবে করবেন?**
কখনো string concatenation করে SQL বানাবেন না। দুটো নিরাপদ পথ:
1. **Whitelist + switch** — সবচেয়ে সহজ ও নিরাপদ:
```csharp
query = sortBy switch
{
    "date"  => desc ? query.OrderByDescending(o => o.Date)  : query.OrderBy(o => o.Date),
    "total" => desc ? query.OrderByDescending(o => o.Total) : query.OrderBy(o => o.Total),
    _       => query.OrderByDescending(o => o.Date)
};
```
2. **Expression tree হাতে বানানো** — বেশি নমনীয়, কিন্তু জটিল:
```csharp
var param = Expression.Parameter(typeof(Order), "o");
var body  = Expression.PropertyOrField(param, allowedColumns[sortBy]);  // ← whitelist!
var lambda = Expression.Lambda(body, param);
query = query.Provider.CreateQuery<Order>(
    Expression.Call(typeof(Queryable), desc ? "OrderByDescending" : "OrderBy",
        [typeof(Order), body.Type], query.Expression, Expression.Quote(lambda)));
```
⚠️ দুই ক্ষেত্রেই **allowed কলামের whitelist বাধ্যতামূলক** — ব্যবহারকারীর string সরাসরি property নাম হিসেবে ব্যবহার করলে তথ্য ফাঁসের ঝুঁকি।

**প্র ২৫: LINQ কি কখনো production-এ নিষিদ্ধ করা উচিত?**
না — কিন্তু দুটো জায়গায় সচেতন হন: (১) প্রতি request-এ লক্ষ বার চলা hot loop, যেখানে allocation মাপা হয়েছে ও প্রমাণিত সমস্যা; (২) Native AOT/trimming-এ `IQueryable` reflection-নির্ভর provider। বাকি ৯৯% কোডে LINQ-এর স্পষ্টতা যেকোনো micro-optimization-এর চেয়ে মূল্যবান। **সবসময় প্রথমে মাপুন, তারপর optimize করুন।**

---

## ৪.১২ নিজে করুন

1. একটা query লিখুন, `ToList()` না করে variable-এ রাখুন। Source-এ item যোগ করে আবার enumerate করে ফল দেখুন।
2. একটা N+1 পরিস্থিতি তৈরি করুন। EF Core-এর SQL logging চালু করে গুনুন কতটা query হলো। তারপর projection দিয়ে ঠিক করুন।
3. `List<int>` capacity সহ ও ছাড়া ১০ লাখ item যোগ করে BenchmarkDotNet দিয়ে সময় ও allocation তুলনা করুন।
4. `bigList.Contains()` vs `hashSet.Contains()` — ১০ হাজার lookup-এ সময় মাপুন।
5. একটা `yield return` method লিখে sharplab.io-তে generate হওয়া state machine class-টা পড়ুন।
6. `WhereIf` extension লিখে আপনার একটা search endpoint refactor করুন। `if` কতটা কমল দেখুন।
7. `Skip(999_000).Take(1000)` আর keyset পেজিং — দুটোর execution plan তুলনা করুন।
8. `ConcurrentDictionary.GetOrAdd`-এ একটা `Console.WriteLine` সহ factory দিয়ে ১০টা thread চালান — factory কতবার চলল দেখুন।

---

## ৪.১৩ এক নজরে

```
IQueryable  → expression tree → SQL         (DB-তে কাজ হয়)
   │ AsEnumerable() / ToList()
   ▼
IEnumerable → delegate → মেমরি              (মেমরিতে কাজ হয়)
```

| চাই | লিখুন |
|---|---|
| অস্তিত্ব যাচাই | `Any()` |
| Key দিয়ে খোঁজা | `Dictionary` / `FrozenDictionary` |
| Unique চেক | `HashSet` |
| Nested সমতল | `SelectMany` |
| ব্যাচ প্রক্রিয়া | `Chunk(n)` |
| শর্তসাপেক্ষ filter | `WhereIf` |
| বড় ডেটা পেজিং | keyset (`Id > lastId`) |
| বড় ডেটা stream | `IAsyncEnumerable` + `[EnumeratorCancellation]` |
| Read-only DB query | `AsNoTracking()` + projection |
| Static lookup | `FrozenDictionary` |

**তিনটে সোনার নিয়ম:**
1. DB query-তে সবসময় **projection** (`Select`) — পুরো entity টানবেন না
2. `ToList()` **যত দেরিতে সম্ভব** — এবং জেনে-বুঝে
3. `IEnumerable<T>` **একবারের বেশি enumerate করবেন না**

---

**পূর্ববর্তী:** [অধ্যায় ০৩](03-csharp-oop.md) · **পরবর্তী:** [অধ্যায় ০৫ — async/await ও Task](05-async-await.md)
