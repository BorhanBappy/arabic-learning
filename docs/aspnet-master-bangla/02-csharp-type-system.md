# অধ্যায় ০২ — C# টাইপ সিস্টেম: value vs reference, stack vs heap, boxing

> "`string` কি value type না reference type?" — এই একটা প্রশ্নে অর্ধেক ইন্টারভিউ প্রার্থী আটকে যান। এই অধ্যায় শেষে আপনি শুধু উত্তর দেবেন না, **কেন** সেটাও বোঝাতে পারবেন।

---

## ২.১ কেন দরকার

টাইপ সিস্টেম না বুঝলে যেসব bug আসে, সেগুলো সবচেয়ে কঠিন bug:

```csharp
var list = new List<Point> { new Point(1, 1) };
list[0].X = 99;              // ⛔ compile error — কেন?

var config = GetConfig();
config.Timeout = 30;          // পরিবর্তন হারিয়ে গেল — কেন?

if (obj1 == obj2) { }         // কখনো true, কখনো false — কেন?
```

এগুলোর প্রতিটার উত্তর একই জায়গায় — value type আর reference type-এর পার্থক্যে।

---

## ২.২ ভিত্তি — দুই পরিবার

C#-এর প্রতিটা টাইপ দুই পরিবারের একটায় পড়ে:

```
                  System.Object
                        │
        ┌───────────────┴───────────────┐
        │                               │
  Value Type                      Reference Type
  (System.ValueType)                     │
        │                                │
 ┌──────┼──────┐              ┌──────────┼──────────┐
 │      │      │              │          │          │
struct  enum  primitive     class    interface   delegate
                            record    array      string
```

### মূল পার্থক্য এক বাক্যে

> **Value type** — variable-এ **মানটাই** থাকে।
> **Reference type** — variable-এ **ঠিকানা** থাকে, মান থাকে অন্য জায়গায়।

```csharp
int a = 5;
int b = a;      // 5-এর একটা কপি হলো
b = 10;
// a এখনো 5 ✅

var p1 = new Person { Name = "করিম" };
var p2 = p1;    // ঠিকানার কপি হলো — একই object
p2.Name = "রহিম";
// p1.Name এখন "রহিম" ⚠️
```

মেমরির ছবি:

```
Value type:
  Stack
  ┌──────────┐
  │ a  =  5  │
  ├──────────┤
  │ b  = 10  │      ← সম্পূর্ণ আলাদা দুটো জায়গা
  └──────────┘

Reference type:
  Stack                    Heap
  ┌──────────────┐        ┌─────────────────────┐
  │ p1 → 0x1000  │───┬───▶│ 0x1000              │
  ├──────────────┤   │    │ Person              │
  │ p2 → 0x1000  │───┘    │   Name = "রহিম"      │
  └──────────────┘        └─────────────────────┘
                            ↑ একটাই object
```

---

## ২.৩ Stack ও Heap — আসল সত্য

⚠️ সবচেয়ে বেশি ছড়ানো ভুল ধারণা: **"value type সবসময় stack-এ থাকে।"** এটা ভুল।

সঠিক নিয়ম:

> একটা variable কোথায় থাকবে তা নির্ভর করে **সে কোথায় ঘোষিত হয়েছে**, টাইপ কী তার উপর না।

| পরিস্থিতি | কোথায় থাকে |
|---|---|
| Method-এর ভেতরে local `int` | Stack |
| Class-এর field হিসেবে `int` | Heap (object-এর ভেতরে) |
| `struct` যা class-এর field | Heap (parent object-এর ভেতরে) |
| `int[]` array-এর element গুলো | Heap (array object-এর ভেতরে) |
| Closure-এ ধরা local variable | Heap (compiler-generated class-এ) |
| `async` method-এর local | Heap (state machine-এ, যদি `await`-এর পরে বেঁচে থাকে) |

```csharp
class Order
{
    public int Id;            // ← int, কিন্তু Heap-এ (Order object-এর ভেতরে)
    public DateTime Date;     // ← struct, কিন্তু Heap-এ
}

void Process()
{
    int local = 5;            // ← Stack-এ
    var order = new Order();  // ← reference Stack-এ, object Heap-এ
    order.Id = local;         // ← Heap-এ কপি হলো
}
```

📌 **ইন্টারভিউ উত্তর:** "Value type-এর মান তার storage location-এ inline থাকে। সেই location stack হতে পারে, heap-এ কোনো object-এর ভেতরে হতে পারে, এমনকি CPU register-ও হতে পারে। 'value type মানেই stack' — এটা একটা সরলীকরণ যা ভুল।"

### দুই memory অঞ্চলের বৈশিষ্ট্য

| | Stack | Heap |
|---|---|---|
| ব্যবস্থাপনা | স্বয়ংক্রিয় — method শেষে pop | GC |
| গতি | অত্যন্ত দ্রুত (pointer বাড়ানো/কমানো) | ধীর (allocation + পরে collection) |
| আকার | সীমিত (thread-প্রতি ~1MB ডিফল্ট) | বড় (available RAM) |
| Thread | প্রতি thread-এর নিজস্ব | সব thread শেয়ার করে |
| ব্যর্থতা | `StackOverflowException` (ধরা যায় না!) | `OutOfMemoryException` |

⚠️ `StackOverflowException` catch করা **যায় না** — process সরাসরি মারা যায়। অসীম recursion লিখলে অ্যাপ কোনো log ছাড়াই বন্ধ হবে।

---

## ২.৪ Struct — কখন ব্যবহার করবেন

```csharp
public readonly record struct Money(decimal Amount, string Currency)
{
    public Money Add(Money other) =>
        other.Currency == Currency
            ? this with { Amount = Amount + other.Amount }
            : throw new InvalidOperationException("মুদ্রা ভিন্ন");
}
```

### struct বেছে নেওয়ার শর্ত (সবগুলো মিললে তবেই)

1. ✅ যৌক্তিকভাবে একটা **মান** — সংখ্যা, তারিখ, স্থানাঙ্ক, টাকা
2. ✅ আকার ছোট (~১৬ বাইটের কম হলে আদর্শ)
3. ✅ **Immutable** (`readonly struct`)
4. ✅ ঘন ঘন তৈরি হয় এবং GC চাপ কমাতে হবে
5. ✅ Inheritance লাগবে না

একটাও না মিললে `class` বা `record` নিন।

### ⛔ Mutable struct — C#-এর সবচেয়ে বিপজ্জনক ফাঁদ

```csharp
⛔ struct Counter
{
    public int Value;
    public void Increment() => Value++;
}

var list = new List<Counter> { new Counter() };
list[0].Increment();          // compile error: cannot modify return value
                              // কারণ list[0] একটা কপি ফেরত দেয়

var arr = new Counter[1];
arr[0].Increment();           // ✅ কাজ করে (array indexer ref ফেরত দেয়)
                              // ⚠️ একই কোড list-এ কাজ করে না, array-তে করে!
```

এই অসঙ্গতিই কারণ যে **struct সবসময় `readonly` করুন**:

```csharp
✅ public readonly struct Counter
{
    public int Value { get; init; }
    public Counter Increment() => this with { Value = Value + 1 };
}
```

`readonly struct` লিখলে compiler নিশ্চিত করে কোনো member state বদলায় না, এবং অপ্রয়োজনীয় defensive copy তৈরি করা বন্ধ করে — **performance-ও ভালো হয়**।

### `ref struct` — stack-only টাইপ

```csharp
Span<char> buffer = stackalloc char[128];   // Span<T> একটা ref struct
```

| নিয়ম | কারণ |
|---|---|
| Heap-এ যেতে পারে না | পুরো পয়েন্টটাই stack-এ থাকা |
| Class-এর field হতে পারে না | Class heap-এ থাকে |
| Box করা যায় না | Box মানে heap |
| `async` method-এ `await`-এর আশেপাশে ব্যবহার করা যায় না | State machine heap-এ যায় |
| Lambda-তে capture করা যায় না | Closure heap-এ যায় |

📌 `Span<T>`, `ReadOnlySpan<T>` — allocation ছাড়া array/string-এর অংশ নিয়ে কাজ করার হাতিয়ার। বিস্তারিত অধ্যায় ৭৭।

---

## ২.৫ Boxing ও Unboxing — নীরব performance ঘাতক

Value type-কে `object` বা interface-এ রাখলে সেটা heap-এ **মোড়ানো** হয়। এটাই boxing।

```csharp
int x = 42;
object boxed = x;        // Boxing — heap-এ allocation
int y = (int)boxed;      // Unboxing — কপি ফেরত + type check
```

মেমরিতে:

```
Stack                 Heap
┌───────────┐        ┌────────────────────┐
│ x = 42    │        │ Object Header (8B) │
├───────────┤        │ MethodTable  (8B)  │
│ boxed  ───┼───────▶│ Value: 42    (4B)  │
└───────────┘        └────────────────────┘
                       ২০+ বাইট, একটা int-এর জন্য!
```

### কোথায় লুকিয়ে boxing হয়

```csharp
// ১. string concatenation (পুরোনো ধরনে)
⛔ string s = "Count: " + count;              // .NET 6+ এ interpolation handler
                                              //   অনেকটা এড়ায়, তবু সতর্ক থাকুন

// ২. non-generic collection
⛔ ArrayList list = new();
   list.Add(42);                              // box
✅ List<int> list = new();                    // no box

// ৩. interface-এ struct রাখা
⛔ IComparable c = 42;                        // box

// ৪. struct-এ ToString/Equals/GetHashCode override না করা
⛔ struct P { public int X; }
   var set = new HashSet<P>();                // ValueType.Equals reflection ব্যবহার করে
                                              //   — ধীর + box
✅ struct P : IEquatable<P> { ... }           // generic constraint boxing এড়ায়

// ৫. params object[]
⛔ Console.WriteLine("{0} {1}", 1, 2);        // দুটো box

// ৬. LINQ-এ nullable/interface রূপান্তর
⛔ items.Cast<object>()
```

### 🧪 Boxing ধরার উপায়

```csharp
// Roslyn analyzer: ClrHeapAllocationAnalyzer
// অথবা BenchmarkDotNet-এ:
[MemoryDiagnoser]
public class MyBench { }
// আউটপুটে Allocated কলাম শূন্য না হলে খুঁজুন কোথায়
```

📌 **হিসাব:** একটা web request-এ ১০০০ বার boxing = ২০KB আবর্জনা। সেকেন্ডে ১০০০ request = ২০MB/সেকেন্ড GC চাপ। এটা Gen 0 collection বাড়িয়ে p99 latency নষ্ট করে।

---

## ২.৬ `string` — বিশেষ reference type

```csharp
string a = "hello";
string b = "hello";
Console.WriteLine(ReferenceEquals(a, b));   // True! — কেন?
```

**String interning:** compile-time-এ জানা string literal গুলো একটা shared pool-এ রাখা হয়। একই literal দুবার লিখলে একই object।

```csharp
string c = new string("hello".ToCharArray());
Console.WriteLine(ReferenceEquals(a, c));        // False
Console.WriteLine(a == c);                       // True — == overload হয়েছে
Console.WriteLine(string.IsInterned(c) != null); // False
```

### string immutable কেন

```csharp
string s = "hello";
s = s + " world";   // নতুন string তৈরি হলো, পুরোনোটা আবর্জনা
```

Immutable হওয়ার কারণে:
- ✅ Thread-safe — lock ছাড়াই শেয়ার করা যায়
- ✅ Hash cache করা যায় → dictionary key হিসেবে দ্রুত
- ✅ Interning সম্ভব → memory সাশ্রয়
- ✅ Security — path/connection string পাস করার পর কেউ বদলাতে পারবে না
- ❌ প্রতিটা পরিবর্তনে নতুন allocation

### ⚠️ Loop-এ string concatenation

```csharp
⛔ string result = "";
   foreach (var item in items)      // ১০০০ item
       result += item + ", ";       // ১০০০টা string allocation, O(n²) কপি

✅ var sb = new StringBuilder();
   foreach (var item in items)
       sb.Append(item).Append(", ");
   var result = sb.ToString();

✅ var result = string.Join(", ", items);   // সবচেয়ে পরিষ্কার
```

📌 **থাম্বরুল:** সংখ্যা জানা ও ছোট (< ৫টা) → `+` বা interpolation ঠিক আছে। Loop বা অজানা সংখ্যা → `StringBuilder` বা `string.Join`।

### String comparison — ⚠️ security-critical

```csharp
⛔ if (userInput.ToLower() == "admin")           // culture-নির্ভর, allocation করে
⛔ if (fileName.EndsWith(".pdf"))                // ডিফল্টে culture-sensitive!

✅ if (userInput.Equals("admin", StringComparison.OrdinalIgnoreCase))
✅ if (fileName.EndsWith(".pdf", StringComparison.OrdinalIgnoreCase))
```

**কেন গুরুত্বপূর্ণ:** তুর্কি locale-এ `"I".ToLower()` = `"ı"` (dotless i), `"i"` না। এটা বাস্তবে security bypass তৈরি করেছে ("Turkish-I problem")।

| `StringComparison` | কখন |
|---|---|
| `Ordinal` | ✅ ডিফল্ট পছন্দ — identifier, key, path, protocol string |
| `OrdinalIgnoreCase` | ✅ case-insensitive identifier |
| `CurrentCulture` | ব্যবহারকারীকে দেখানো তালিকা sort করা |
| `InvariantCulture` | ⚠️ প্রায় কখনোই দরকার হয় না |

---

## ২.৭ Nullable — দুই রকম

### Nullable value type: `int?`

এটা আসলে একটা struct:

```csharp
public struct Nullable<T> where T : struct
{
    public bool HasValue { get; }
    public T Value { get; }        // HasValue false হলে exception
}

int? age = null;
if (age.HasValue) { ... }
int actual = age ?? 0;             // null-coalescing
int forced = age!.Value;           // ⚠️ null হলে InvalidOperationException
```

⚠️ `int?` **box করলে** — যদি `HasValue == false`, তাহলে box হয়ে `null` হয়, `Nullable<int>` না:

```csharp
int? n = null;
object o = n;                  // o আসলে null
Console.WriteLine(o == null);  // True
Console.WriteLine(o is int);   // False
```

### Nullable reference type (NRT): `string?`

এটা **runtime type না — শুধু compiler-এর warning ব্যবস্থা**।

```csharp
#nullable enable

string name = null;      // ⚠️ CS8600 warning
string? maybe = null;    // ✅ ঠিক আছে

void Print(string? s)
{
    Console.WriteLine(s.Length);      // ⚠️ CS8602 possible null dereference
    Console.WriteLine(s!.Length);     // warning দমন — ⛔ প্রমাণ ছাড়া করবেন না
    if (s is not null)
        Console.WriteLine(s.Length);  // ✅ compiler flow analysis বোঝে
}
```

⚠️ **NRT runtime-এ কিছুই enforce করে না।** Reflection, JSON deserialization, বা nullable-অসচেতন লাইব্রেরি থেকে `null` ঢুকতেই পারে। তাই public API boundary-তে এখনো guard লাগে:

```csharp
public void Register(string email)
{
    ArgumentException.ThrowIfNullOrWhiteSpace(email);   // .NET 8+
    ArgumentNullException.ThrowIfNull(email);           // reference টাইপের জন্য
    // ...
}
```

### Nullability attribute — flow analysis-কে শেখানো

```csharp
public bool TryGet(string key, [NotNullWhen(true)] out User? user) { ... }

if (TryGet("a", out var u))
    Console.WriteLine(u.Name);   // ✅ কোনো warning নেই — compiler বুঝেছে

[return: NotNullIfNotNull(nameof(input))]
public static string? Trim(string? input) => input?.Trim();

public void Validate([NotNull] string? s)   // এই method ফিরলে s নিশ্চিত non-null
{
    ArgumentNullException.ThrowIfNull(s);
}
```

📌 এই attribute গুলো জানা মানেই আপনি nullable নিয়ে অন্যদের থেকে এক ধাপ এগিয়ে।

---

## ২.৮ সমতা (Equality) — সবচেয়ে গোলমেলে অংশ

```csharp
                    ==                    .Equals()
Value type      মান তুলনা              মান তুলনা
class (default) reference তুলনা         reference তুলনা
string          মান তুলনা (overload)    মান তুলনা
record          মান তুলনা (generated)   মান তুলনা
```

```csharp
class Point { public int X, Y; }
var a = new Point { X = 1 };
var b = new Point { X = 1 };
a == b;         // False — ভিন্ন object
a.Equals(b);    // False

record RPoint(int X, int Y);
var c = new RPoint(1, 0);
var d = new RPoint(1, 0);
c == d;         // True ✅ — record মান তুলনা করে
```

### ⚠️ `object` টাইপে ফেললে `==` বদলে যায়

```csharp
string s1 = "hel";
string s2 = s1 + "lo";       // runtime-এ তৈরি, interned না
string s3 = "hello";

s2 == s3;                    // True  (string ==  overload)
(object)s2 == (object)s3;    // False (reference তুলনা!) ⚠️
```

📌 এজন্যই generic কোডে `==` লিখবেন না:

```csharp
⛔ bool Same<T>(T a, T b) => a == b;      // compile error বা ভুল আচরণ
✅ bool Same<T>(T a, T b) => EqualityComparer<T>.Default.Equals(a, b);
```

### সঠিকভাবে equality implement করা

```csharp
public sealed class Sku : IEquatable<Sku>
{
    public string Code { get; }

    public Sku(string code) =>
        Code = code ?? throw new ArgumentNullException(nameof(code));

    public bool Equals(Sku? other) =>
        other is not null &&
        (ReferenceEquals(this, other) ||
         string.Equals(Code, other.Code, StringComparison.Ordinal));

    public override bool Equals(object? obj) => Equals(obj as Sku);

    public override int GetHashCode() =>
        StringComparer.Ordinal.GetHashCode(Code);

    public static bool operator ==(Sku? a, Sku? b) =>
        a is null ? b is null : a.Equals(b);

    public static bool operator !=(Sku? a, Sku? b) => !(a == b);
}
```

**নিয়মগুলো (চুক্তি ভাঙলে `Dictionary` ও `HashSet` ভাঙবে):**

1. `Equals` true হলে `GetHashCode` অবশ্যই সমান হবে
2. `GetHashCode` সমান হলে `Equals` true হতেই হবে এমন না (collision স্বাভাবিক)
3. Object যতক্ষণ collection-এ আছে ততক্ষণ hash বদলানো যাবে না → ⛔ mutable field দিয়ে hash বানাবেন না
4. `Equals` কখনো exception ছুঁড়বে না
5. `x.Equals(x)` সবসময় true (reflexive), `x.Equals(y) == y.Equals(x)` (symmetric)

⛔ **ক্লাসিক bug:**

```csharp
class User { public string Name { get; set; } = "";
             public override int GetHashCode() => Name.GetHashCode(); }

var set = new HashSet<User>();
var u = new User { Name = "করিম" };
set.Add(u);
u.Name = "রহিম";           // hash বদলে গেল
set.Contains(u);            // False! object ভেতরে আছে কিন্তু খুঁজে পাওয়া যাচ্ছে না
```

📌 আজকাল বেশিরভাগ ক্ষেত্রে হাতে না লিখে **`record`** ব্যবহার করুন — compiler সব সঠিকভাবে generate করে।

---

## ২.৯ Type conversion

```csharp
// ১. Implicit — তথ্য হারায় না
int i = 42;
long l = i;
double d = i;

// ২. Explicit cast — তথ্য হারাতে পারে
double x = 3.99;
int y = (int)x;              // 3 — truncate, round না!

// ৩. Checked/unchecked
int max = int.MaxValue;
int overflow = unchecked(max + 1);   // -2147483648 (নীরবে wrap)
int guarded  = checked(max + 1);     // OverflowException ✅

// ৪. as — ব্যর্থ হলে null (শুধু reference/nullable)
var s = obj as string;       // null যদি string না হয়

// ৫. is + pattern
if (obj is string str && str.Length > 0) { ... }

// ৬. Parse পরিবার
int.Parse("42");                              // ব্যর্থ হলে exception
int.TryParse("42", out var n);                // ✅ ব্যবহারকারীর ইনপুটে এটা
int.Parse("42", CultureInfo.InvariantCulture); // ✅ machine data-তে culture দিন
```

⚠️ **Culture বিপদ:**

```csharp
// bn-BD বা de-DE culture-এ:
decimal.Parse("1,234")     // ভিন্ন culture-এ ভিন্ন অর্থ — 1234 নাকি 1.234?
```
**নিয়ম:** ব্যবহারকারীর ইনপুট → `CurrentCulture`; ফাইল/API/DB থেকে আসা ডেটা → **সবসময় `InvariantCulture`**।

⛔ **Overflow-এর নীরব বিপদ:** .NET-এ integer arithmetic ডিফল্টে `unchecked`। টাকা বা পরিমাণের হিসাবে `checked` ব্যবহার করুন, অথবা project-wide:

```xml
<CheckForOverflowUnderflow>true</CheckForOverflowUnderflow>
```

---

## ২.১০ ⚠️ সাধারণ ভুল ও সমাধান

### ভুল ১: struct পাস করার সময় কপি হচ্ছে বুঝতে না পারা

```csharp
⛔ void Reset(BigStruct s) { s.Value = 0; }    // কলারে কোনো প্রভাব নেই
✅ void Reset(ref BigStruct s) { s.Value = 0; }
✅ void Read(in BigStruct s) { ... }           // readonly reference — কপি এড়ায়
```
বড় struct (> ১৬ বাইট) পাস করার সময় `in` ব্যবহার করলে কপির খরচ বাঁচে।

### ভুল ২: `decimal`-এর বদলে `double` দিয়ে টাকা

```csharp
⛔ double price = 0.1 + 0.2;    // 0.30000000000000004
✅ decimal price = 0.1m + 0.2m; // 0.3
```
`double` binary floating point — দশমিক ভগ্নাংশ ঠিকভাবে ধরতে পারে না। **টাকা, পরিমাণ, শতাংশ → সবসময় `decimal`।**

### ভুল ৩: default(struct) invalid state তৈরি করছে

```csharp
⛔ public readonly struct Email
   {
       public string Value { get; }
       public Email(string v) => Value = Validate(v);
   }
   Email e = default;        // Value == null! constructor চলেইনি
```
Struct-এর parameterless constructor বাইপাস করা যায় (`default`, array element, `Activator`)। **অপরিহার্য validation থাকলে `class`/`record` নিন।**

### ভুল ৪: Interface implement করা struct box হচ্ছে

```csharp
⛔ void Process(IComparable item) { }
   Process(42);                          // box

✅ void Process<T>(T item) where T : IComparable<T> { }
   Process(42);                          // no box — generic constraint
```

### ভুল ৫: null-forgiving (`!`) দিয়ে warning ঢাকা

```csharp
⛔ var user = _db.Find(id)!;      // warning গেল, NullReferenceException রইল
✅ var user = _db.Find(id)
              ?? throw new NotFoundException($"User {id} নেই");
```

---

## ২.১১ 🔧 সমস্যা সমাধান টেবিল

| লক্ষণ | কারণ | সমাধান |
|---|---|---|
| `Cannot modify the return value of ...` | Mutable struct একটা property/indexer থেকে ফিরছে | Struct-কে `readonly` করুন, বা local-এ কপি নিয়ে কাজ করুন |
| Struct-এ পরিবর্তন হারিয়ে যাচ্ছে | কপি semantics | `ref`/`ref return` ব্যবহার করুন, বা class-এ রূপান্তর |
| `HashSet.Contains` false দিচ্ছে যদিও item আছে | Mutable field দিয়ে `GetHashCode` | Immutable key ব্যবহার করুন |
| `Dictionary` lookup ধীর | struct key-তে `IEquatable<T>` নেই → boxing + reflection | `IEquatable<T>` implement, বা `record struct` |
| `==` কখনো true কখনো false | `object` টাইপে fall back করে reference তুলনা | `Equals` বা `EqualityComparer<T>.Default` |
| তারিখ/সংখ্যা parse ভিন্ন মেশিনে ভিন্ন | Culture | `InvariantCulture` |
| হিসাবে ০.০১ পার্থক্য | `double` দিয়ে টাকা | `decimal` |
| `NullReferenceException` যদিও NRT চালু | NRT runtime-এ enforce করে না | Boundary-তে `ArgumentNullException.ThrowIfNull` |
| GC Gen0 অস্বাভাবিক বেশি | লুকানো boxing | `[MemoryDiagnoser]` দিয়ে benchmark, allocation analyzer |
| `StackOverflowException`, কোনো log নেই | অসীম recursion বা বিশাল `stackalloc` | Recursion → iteration; `stackalloc` আকার সীমিত করুন |

---

## ২.১২ 📌 প্রশ্নোত্তর

### 🟢 L1

**প্র ১: Value type আর reference type-এর পার্থক্য?**
Value type-এ variable মানটাই ধারণ করে; assign করলে কপি হয়। Reference type-এ variable একটা ঠিকানা ধারণ করে; assign করলে ঠিকানা কপি হয়, object একটাই থাকে।

**প্র ২: `string` কোনটা?**
Reference type। তবে immutable এবং `==` overload করা থাকায় value type-এর মতো আচরণ করে — এটাই বিভ্রান্তির কারণ।

**প্র ৩: `struct` আর `class`-এর মূল পার্থক্য ৩টা?**
(১) struct value type, class reference type। (২) struct inherit করা যায় না (interface implement করা যায়)। (৩) struct-এর ডিফল্ট মান `default` — `null` না।

**প্র ৪: Boxing কী?**
Value type-কে `object` বা interface-এ রূপান্তর — heap-এ একটা wrapper object তৈরি হয়, মান সেখানে কপি হয়।

**প্র ৫: `int?` মানে কী?**
`Nullable<int>` — একটা struct যাতে `HasValue` (bool) আর `Value` (int) থাকে। `null` ধরতে পারে।

**প্র ৬: `const` আর `readonly`-র পার্থক্য?**
`const` compile-time constant, call site-এ inline হয়ে যায়, শুধু primitive/string। `readonly` runtime-এ constructor পর্যন্ত সেট করা যায়, যেকোনো টাইপ।
⚠️ `const` লাইব্রেরিতে রাখলে বিপদ — ভোক্তা recompile না করলে পুরোনো মান নিয়েই চলবে।

**প্র ৭: টাকা রাখতে কোন টাইপ?**
`decimal` — ২৮–২৯ ডিজিট নির্ভুলতা, দশমিক ভিত্তিক। কখনো `double`/`float` না।

### 🟡 L2

**প্র ৮: "Value type stack-এ থাকে" — এটা কি সত্য?**
না। Class-এর field হিসেবে থাকা `int` heap-এ থাকে, array-এর element heap-এ থাকে, closure-এ ধরা local heap-এ যায়। সঠিক কথা: value type তার storage location-এ inline থাকে।

**প্র ৯: Boxing কেন সমস্যা?**
প্রতিটা box = একটা heap allocation (২০+ বাইট একটা `int`-এর জন্য) + পরে GC-র কাজ। High-throughput কোডে এটা Gen 0 collection বাড়িয়ে tail latency নষ্ট করে।

**প্র ১০: `readonly struct` কেন লিখবেন?**
(১) Immutability compiler-enforced হয়। (২) Compiler defensive copy তৈরি করা বন্ধ করে — `in` parameter বা `readonly` field-এ method কল করলে non-readonly struct-এ প্রতিবার কপি হতো। ফলে সঠিকতা ও performance দুটোই ভালো।

**প্র ১১: `ref`, `out`, `in`-এর পার্থক্য?**
`ref` — কলারে অবশ্যই initialize করা থাকতে হবে, method পড়তে ও লিখতে পারে। `out` — কলারে initialize লাগে না, method-কে অবশ্যই ফেরার আগে সেট করতে হবে। `in` — readonly reference, কপি এড়াতে (বড় struct-এর জন্য)।

**প্র ১২: String interning কী?**
Compile-time string literal গুলো একটা shared pool-এ রাখা হয়, তাই একই literal একই object reference পায়। Memory বাঁচে। `string.Intern()` দিয়ে runtime string-ও pool-এ যোগ করা যায় — তবে ⚠️ pool কখনো collect হয় না, তাই এটা memory leak-এর উৎস হতে পারে।

**প্র ১৩: `StringComparison.Ordinal` কেন ডিফল্ট পছন্দ?**
দ্রুত (byte তুলনা), predictable (culture-নিরপেক্ষ), এবং নিরাপদ (Turkish-I জাতীয় bug হয় না)। Identifier, key, path, protocol-এর তুলনায় সবসময় এটা।

**প্র ১৪: Nullable reference type কি runtime protection দেয়?**
না। এটা কেবল compile-time static analysis। Attribute হিসেবে metadata-তে থাকে, কিন্তু runtime কিছু enforce করে না। JSON deserializer বা reflection দিয়ে `null` ঢুকতেই পারে।

**প্র ১৫: `Equals` override করলে `GetHashCode`-ও কেন করতে হয়?**
`Dictionary`/`HashSet` প্রথমে hash দিয়ে bucket খোঁজে, তারপর সেই bucket-এ `Equals` চালায়। Hash অসঙ্গত হলে সমান object ভিন্ন bucket-এ পড়বে এবং কখনো খুঁজে পাওয়া যাবে না।

### 🟠 L3

**প্র ১৬: Defensive copy কী, কখন হয়?**
Compiler যখন নিশ্চিত না যে একটা method struct-এর state বদলাবে কিনা, তখন নিরাপত্তার জন্য কপি বানিয়ে সেই কপিতে method চালায়। `readonly` field বা `in` parameter-এ non-readonly struct-এর method কল করলে এটা হয় — hot loop-এ নীরবে ২–৩ গুণ ধীর করে দিতে পারে। সমাধান: `readonly struct`, বা অন্তত `readonly` method।

**প্র ১৭: `Span<T>` কেন `class`-এর field হতে পারে না?**
`Span<T>` একটা `ref struct` — সে stack-এ থাকা memory বা pinned memory-র দিকে নির্দেশ করতে পারে। Class-এর field হলে সেটা heap-এ যেত এবং object-টা বেঁচে থাকতে পারত যখন underlying stack frame মুছে গেছে → dangling reference। তাই compiler নিষিদ্ধ করে।

**প্র ১৮: `record class` আর `record struct`-এর পার্থক্য?**
`record class` (বা শুধু `record`) — reference type, value-based equality generate হয়, `with` expression clone করে। `record struct` — value type, একইভাবে equality পায়, কিন্তু কপি semantics। `readonly record struct` = immutable value object-এর আদর্শ রূপ।

**প্র ১৯: `default(T)` generic-এ কী দেয়?**
`T` reference type হলে `null`, value type হলে সব field-এর zero মান। .NET 7+ এ `T?` লিখলে nullable-aware হয়। সতর্কতা: `default` struct-এর constructor বাইপাস করে, তাই invariant ভাঙতে পারে।

**প্র ২০: Struct-এ parameterless constructor (C# 10+) কি নিরাপদ?**
`public struct P { public P() { X = 5; } }` লেখা যায় — কিন্তু ⚠️ `default(P)`, `new P[10]`, `Array.Resize`, deserialization — এসব ক্ষেত্রে সেই constructor **চলে না**। তাই এর উপর নির্ভর করে invariant প্রতিষ্ঠা করা যাবে না।

**প্র ২১: `object.ReferenceEquals`, `==`, `Equals` — কখন কোনটা?**
`ReferenceEquals` — কখনোই overload হয় না, খাঁটি identity তুলনা। `==` — overload হতে পারে, static binding (compile-time type অনুযায়ী ঠিক হয়)। `Equals` — virtual, runtime type অনুযায়ী চলে। Generic কোডে `EqualityComparer<T>.Default` ব্যবহার করুন, কারণ সেটা `IEquatable<T>` থাকলে সেটা নেয়, নাহলে `Equals`, এবং boxing এড়ায়।

**প্র ২২: `GetHashCode` কীভাবে লিখবেন? `HashCode.Combine` কী?**
```csharp
public override int GetHashCode() => HashCode.Combine(Code, Version);
```
`HashCode.Combine` ভালো distribution দেয় এবং প্রতি process-এ randomized seed ব্যবহার করে (hash-flooding DoS প্রতিরোধ)। ⚠️ এজন্যই hash কখনো persist করবেন না — পরের run-এ ভিন্ন হবে।

### 🔴 L4

**প্র ২৩: একটা DDD value object কীভাবে ডিজাইন করবেন — struct না record?**
```csharp
public readonly record struct Money(decimal Amount, Currency Currency);   // ছোট, hot path
public sealed record Address(string Street, string City, string PostCode); // বড়, কম তৈরি হয়
```
সিদ্ধান্তের সূত্র: ≤ ১৬ বাইট এবং প্রচুর তৈরি হয় → `readonly record struct`। বড় বা validation-ভারী → `sealed record class` (কারণ `default` bypass-এর ঝুঁকি নেই)। Validation থাকলে primary constructor-এর বদলে private constructor + static factory:
```csharp
public sealed record Email
{
    public string Value { get; }
    private Email(string v) => Value = v;
    public static Result<Email> Create(string v) =>
        IsValid(v) ? new Email(v) : Result.Fail<Email>("অবৈধ ইমেইল");
}
```

**প্র ২৪: একটা hot API endpoint-এ allocation শূন্যের কাছে আনতে টাইপ-লেভেল কী কী করবেন?**
1. DTO-গুলো `readonly record struct` করুন যদি ছোট হয়
2. `string` concat বাদ → `string.Create` বা `Utf8JsonWriter`-এ সরাসরি লিখুন
3. Interface-এর বদলে generic constraint (`where T : IFoo`) — devirtualize + no box
4. `Span<T>`/`ReadOnlySpan<char>` দিয়ে parsing, `Substring` নয় → `AsSpan().Slice()`
5. `ArrayPool<T>.Shared` দিয়ে buffer reuse
6. `List<T>`-এর বদলে জানা আকারে `T[]` বা `CollectionsMarshal.AsSpan(list)`
7. LINQ hot path থেকে সরান (delegate + iterator allocation করে)
8. পরিমাপ করুন — `[MemoryDiagnoser]` ছাড়া এগুলোর একটাও করবেন না

**প্র ২৫: একটা লাইব্রেরির public API-তে struct প্রকাশ করা কেন ঝুঁকিপূর্ণ?**
Struct-এর layout তার binary contract-এর অংশ। Field যোগ করলে আকার বদলায় → ভোক্তার recompile ছাড়া binary incompatible। Class-এ field যোগ করা নিরাপদ, কারণ ভোক্তা কেবল reference ধরে রাখে। তাই public API-তে struct শুধু তখনই যখন টাইপটা সত্যিই চূড়ান্ত ও অপরিবর্তনীয় (`Money`, `Point`)।

**প্র ২৬: `IEquatable<T>` না থাকলে struct-এর `Equals` কীভাবে কাজ করে, খরচ কত?**
`ValueType.Equals` — যদি struct-এ কোনো reference field না থাকে এবং padding না থাকে, runtime দ্রুত byte-wise তুলনা করে। নাহলে **reflection দিয়ে প্রতিটা field ঘুরে ঘুরে তুলনা করে** — অত্যন্ত ধীর, এবং প্রতিটা field box হয়। একটা `Dictionary<MyStruct, X>`-এ এটা ১০০ গুণ ধীর হতে পারে। তাই যেকোনো struct যা key হিসেবে ব্যবহৃত হবে, তাতে অবশ্যই `IEquatable<T>` (বা `record struct` — যা এটা auto-generate করে)।

---

## ২.১৩ নিজে করুন

1. একটা `class Point` আর `struct Point` বানিয়ে দুটোকেই method-এ পাস করে ভেতরে বদলান। কলারে কী দেখছেন লিখুন।
2. `[MemoryDiagnoser]` সহ BenchmarkDotNet দিয়ে `ArrayList` vs `List<int>`-এ ১ লাখ int যোগ করার allocation তুলনা করুন।
3. একটা mutable `GetHashCode` সহ class বানিয়ে `HashSet`-এ যোগ করুন, তারপর field বদলে `Contains` করুন — নিজের চোখে bug দেখুন।
4. `decimal` vs `double`-এ `0.1 + 0.2 == 0.3` চালিয়ে দেখুন।
5. `string s = null;` সহ একটা method লিখে `#nullable enable` চালু/বন্ধ করে warning-এর পার্থক্য দেখুন।
6. `readonly struct` আর সাধারণ `struct`-এ একই method একটা `in` parameter দিয়ে ১ কোটি বার কল করে benchmark করুন — defensive copy-র খরচ নিজের চোখে দেখুন।
7. sharplab.io-তে `foreach (var x in list)` লিখে দেখুন `List<T>`-এর enumerator box হয় কিনা, আর `IEnumerable<T>`-এ করলে কী বদলায়।

---

## ২.১৪ এক নজরে

| সিদ্ধান্ত | নিন |
|---|---|
| ছোট, immutable, প্রচুর তৈরি হয় | `readonly record struct` |
| Domain entity, identity আছে | `sealed class` |
| DTO / value object | `sealed record` |
| টাকা / পরিমাণ | `decimal` |
| String তুলনা | `StringComparison.Ordinal(IgnoreCase)` |
| Loop-এ string বানানো | `StringBuilder` / `string.Join` |
| Struct-কে key হিসেবে | অবশ্যই `IEquatable<T>` |
| Generic-এ সমতা | `EqualityComparer<T>.Default` |
| বড় struct পাস | `in` parameter |
| Public API-তে টাইপ | class/record কে প্রাধান্য দিন |
| Null নিয়ে | NRT + boundary-তে `ThrowIfNull` |

---

**পূর্ববর্তী:** [অধ্যায় ০১](01-dotnet-ecosystem.md) · **পরবর্তী:** [অধ্যায় ০৩ — OOP ও Composition](03-csharp-oop.md)
