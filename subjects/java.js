/* Subject: Core Java, part 1 (chapters 1-6). Chapters 7-12 are appended in java-2.js. */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subject({
  id: "java-core", title: "Core Java", icon: "Jv", group: "Java & Spring",
  blurb: "Modern Java from the bytecode up: the JDK and the JVM, types and memory, records, sealed types and pattern matching, generics, collections internals, exceptions, lambdas and streams, concurrency and the Java Memory Model, virtual threads, garbage collection and the JIT, I/O and HTTP, and the build and test tooling every Java team uses. Every example runs on Java 21 and shows why it works, what the JVM does underneath and how it breaks.",
  whyLearn: "Java runs a large share of the world's backend systems: banks, e-commerce, search, streaming and the data platforms (Kafka, Spark, Flink, Elasticsearch, Cassandra) that feed AI systems. AI engineers meet it when they put models behind enterprise APIs, build retrieval and agent services with Spring AI or LangChain4j, or tune the JVM services that call their models. Knowing how the JVM actually behaves (memory model, garbage collection, the JIT, virtual threads) is what separates code that works on a laptop from services that hold up at scale.",
  outcomes: [
    "Explain how javac, bytecode, class loading and the JIT turn a source file into running machine code",
    "Reason precisely about primitives, references, the heap, the string pool, boxing, overflow and floating point",
    "Model a domain with classes, interfaces, records, enums and sealed hierarchies, and use pattern matching over them",
    "Write generic APIs that compile cleanly, using bounded types and wildcards (PECS), and explain erasure",
    "Pick the right collection and explain HashMap, TreeMap and LinkedHashMap internals",
    "Design exceptions and resource handling for services, and write clear functional code with streams and Optional",
    "Write correct concurrent code: executors, CompletableFuture, locks, volatile and happens-before, atomics and virtual threads",
    "Read GC logs and JFR recordings, choose a collector, and build, test and package a project with Maven or Gradle and JUnit 5",
  ],
  chapters: [
  /* ------------------------------------------------------------------ 1 */
  {
    id: "jdk-jvm", title: "The JDK, the JVM and your first program",
    lead: "What actually happens between typing <code>java Main.java</code> and seeing output: compilation to bytecode, class loading, verification, interpretation and just-in-time compilation.",
    body: `<p>Java is a <b>compiled-then-interpreted-then-compiled-again</b> language. The <code>javac</code> compiler turns source code into <b>bytecode</b>: a compact instruction set for a virtual stack machine, stored in <code>.class</code> files. The <b>Java Virtual Machine</b> (JVM) loads those classes, verifies that the bytecode is safe, interprets it, and compiles the hot parts to native machine code with a <b>just-in-time</b> (JIT) compiler while the program runs. The same <code>.class</code> file runs on Linux, macOS and Windows, on x86 and ARM, which is the original "write once, run anywhere" promise.</p>
<p><b>JDK, JRE, JVM.</b> The <b>JVM</b> is the engine that executes bytecode (HotSpot is the standard implementation). The <b>JDK</b> (Java Development Kit) is the JVM plus the class library plus the tools: <code>javac</code>, <code>java</code>, <code>jshell</code>, <code>javap</code>, <code>jar</code>, <code>jlink</code>, <code>jcmd</code>, <code>jfr</code>. Since Java 11 there is no separate JRE download from Oracle; you install a JDK, or build a trimmed runtime for production with <code>jlink</code>. Popular free builds of OpenJDK include Eclipse Temurin, Amazon Corretto, Azul Zulu, Microsoft Build of OpenJDK and Oracle's OpenJDK builds.</p>
<p><b>Release cadence.</b> Since Java 10 (2018) a new feature release ships every six months, in March and September. Some releases are <b>long-term support</b> (LTS) releases that vendors patch for years: 8 (2014), 11 (2018), 17 (2021), 21 (September 2023) and 25 (September 2025). Most production services run an LTS release; this subject targets Java 21 and points out what changed in 25.</p>
<table class="mini-table"><thead><tr><th>Tool</th><th>What it does</th></tr></thead><tbody>
<tr><td><code>javac</code></td><td>compiles <code>.java</code> to <code>.class</code> bytecode</td></tr>
<tr><td><code>java</code></td><td>starts a JVM and runs a class, a jar, or (since Java 11) a single source file</td></tr>
<tr><td><code>jshell</code></td><td>an interactive read-eval-print loop (Java 9+)</td></tr>
<tr><td><code>javap</code></td><td>disassembles <code>.class</code> files so you can read the bytecode</td></tr>
<tr><td><code>jcmd</code>, <code>jfr</code>, <code>jstack</code></td><td>inspect a running JVM: threads, heap, flight recordings</td></tr>
<tr><td><code>jar</code>, <code>jlink</code>, <code>jpackage</code></td><td>package classes into a jar, a custom runtime image or a native installer</td></tr></tbody></table>`,
    sections: [
      { t: "From source file to running program",
        body: `<p>A Java program is a set of classes. Execution starts at a method with the exact signature <code>public static void main(String[] args)</code>. During development you can skip the separate compile step: <code>java Main.java</code> (source-file mode, Java 11+) compiles the file in memory and runs it without writing any <code>.class</code> file. For real projects you compile with <code>javac</code> (usually through Maven or Gradle) and run the compiled classes or a jar.</p>`,
        syntax: R`
javac -d out src/Main.java      # compile: writes out/Main.class
java -cp out Main               # run the compiled class from the class path
java Main.java                  # source-file mode: compile in memory and run
java -jar app.jar               # run a jar whose manifest names the main class
jshell                          # interactive: try expressions without a class`, lang: "sh",
        diagram: D.flow([{ t: "Main.java", s: "source text" }, { t: "javac", s: "parse, type-check", c: "acc" }, { t: "Main.class", s: "bytecode", c: "vio" }, { t: "class loader", s: "load, verify, link", c: "alt" }, { t: "interpreter + JIT", s: "machine code", c: "hi" }]),
        caption: "The two compilers: javac (ahead of time, to bytecode) and the JIT inside the JVM (at run time, to machine code).",
        code: { title: "Example", java: R`
public class Main {
    public static void main(String[] args) {
        String model = "embedding-small";
        int dims = 384;
        System.out.println("Serving " + model + " with " + dims + " dimensions");
        System.out.println("Java feature release: " + Runtime.version().feature());
        System.out.println("Arguments received: " + args.length);
    }
}` },
        output: R`
Serving embedding-small with 384 dimensions
Java feature release: 21
Arguments received: 0`,
        works: `<p>The launcher looks up the class you named, finds a method that is <code>public</code>, <code>static</code>, returns <code>void</code>, is called <code>main</code> and takes a single <code>String[]</code>, and calls it with the command-line arguments. It is <code>static</code> because no object of <code>Main</code> exists yet when the program starts, and <code>public</code> because the launcher calls it from outside the class.</p>`,
        steps: [
          "<code>javac</code> parses the source into a syntax tree, resolves every name and checks every type. Any type error stops compilation here, before anything runs.",
          "It writes bytecode for each method plus a <b>constant pool</b> (the strings, class names and method references the code uses) into <code>Main.class</code>. In source-file mode this happens in memory.",
          "The <code>java</code> launcher starts the JVM, which loads <code>Main</code> through the application class loader, <b>verifies</b> the bytecode (stack depths and types are consistent, no jumps outside the method) and links it.",
          "The launcher looks up <code>main(String[])</code> by name and descriptor and invokes it. The interpreter runs the bytecode; methods that become hot are compiled to machine code by the JIT.",
          "<code>System.out.println</code> writes through a buffered stream to file descriptor 1. When <code>main</code> returns and no non-daemon threads are left, the JVM exits with status 0.",
        ],
        breaks: { t: "A main method with the wrong signature", lang: "java", code: R`
public class Main {
    static void main(String args) {
        System.out.println("never printed");
    }
}`, error: R`
error: can't find main(String[]) method in class: Main`,
          why: `<p>The class compiles fine: <code>main(String)</code> is a legal method. The failure happens in step 4, when the launcher looks for a method named <code>main</code> with descriptor <code>([Ljava/lang/String;)V</code>, that is, one <code>String[]</code> parameter and a <code>void</code> result. Java 21 does not find one and refuses to start. (Java 25 relaxed the rules so that instance <code>main</code> methods and <code>main()</code> without parameters also work, but the parameter must still be <code>String[]</code> if present.)</p>`,
          fix: R`
public class Main {
    public static void main(String[] args) {
        System.out.println("now it starts");
    }
}` },
        tip: "Use <code>java Main.java</code> for experiments and scripts, and a build tool for anything with more than one file or any dependency." },

      { t: "Bytecode: what javac really produces",
        body: `<p>Bytecode is the instruction set of an abstract <b>stack machine</b>. Each method gets an <b>operand stack</b> and an array of <b>local variable slots</b>. Instructions push and pop values: <code>iload_0</code> pushes local slot 0 (an <code>int</code>), <code>iadd</code> pops two ints and pushes their sum, <code>ireturn</code> returns the top of the stack. The leading letter tells you the type: <code>i</code> for int, <code>l</code> for long, <code>d</code> for double, <code>a</code> for a reference. The <code>javap -c</code> tool prints it. You rarely read bytecode day to day, but it explains many Java behaviours: string concatenation, autoboxing, lambdas and <code>synchronized</code> are all visible there.</p>`,
        syntax: R`
javac Add.java
javap -c -p Add.class        # -c: show bytecode, -p: include private members
javap -v Add.class           # verbose: constant pool, class file version, flags`, lang: "sh",
        code: { title: "Example", java: R`
import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("atlas");
        Path src = dir.resolve("Add.java");
        Files.writeString(src, """
            public class Add {
                static int add(int a, int b) { return a + b; }
            }
            """);
        // javac and javap are available inside the JDK as ToolProviders
        ToolProvider javac = ToolProvider.findFirst("javac").orElseThrow();
        ToolProvider javap = ToolProvider.findFirst("javap").orElseThrow();
        int rc = javac.run(System.out, System.err, "-d", dir.toString(), src.toString());
        System.out.println("javac exit code: " + rc);

        byte[] bytes = Files.readAllBytes(dir.resolve("Add.class"));
        System.out.printf("magic: %02X%02X%02X%02X, major version: %d%n",
                bytes[0], bytes[1], bytes[2], bytes[3], ((bytes[6] & 0xFF) << 8) | (bytes[7] & 0xFF));

        StringWriter out = new StringWriter();
        javap.run(new PrintWriter(out), new PrintWriter(System.err), "-c", "-p", dir.resolve("Add.class").toString());
        out.toString().lines().filter(l -> !l.startsWith("Compiled")).forEach(System.out::println);
    }
}` },
        output: R`
javac exit code: 0
magic: CAFEBABE, major version: 65
public class Add {
  public Add();
    Code:
       0: aload_0
       1: invokespecial #1                  // Method java/lang/Object."<init>":()V
       4: return

  static int add(int, int);
    Code:
       0: iload_0
       1: iload_1
       2: iadd
       3: ireturn
}`,
        works: `<p>Every class file starts with the magic number <code>0xCAFEBABE</code>, then a minor and a major version. Major version 65 means "Java 21 class file format" (Java 8 is 52, 11 is 55, 17 is 61, 25 is 69: the major version is the feature release plus 44). The disassembly shows two methods: <code>add</code>, and a constructor that javac generated because the class declared none. The constructor's only job is to call <code>Object</code>'s constructor.</p>`,
        steps: [
          "<code>add</code> is <code>static</code>, so local slot 0 holds <code>a</code> and slot 1 holds <code>b</code>. (In an instance method slot 0 is <code>this</code>.)",
          "<code>iload_0</code> and <code>iload_1</code> push the two ints onto the operand stack.",
          "<code>iadd</code> pops both, adds them with 32-bit wrap-around arithmetic and pushes the result. Overflow is silent because the instruction is defined that way.",
          "<code>ireturn</code> pops the int and returns it to the caller's operand stack. The JIT later turns these four instructions into a single machine <code>add</code>.",
          "<code>#1</code> in the constructor is an index into the constant pool, where the reference to <code>java/lang/Object.&lt;init&gt;:()V</code> is stored as text and resolved at link time.",
        ],
        breaks: { t: "Running a class compiled for a newer Java", lang: "java", code: R`
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("atlas");
        Files.writeString(dir.resolve("Add.java"), "public class Add {}");
        ToolProvider.findFirst("javac").orElseThrow()
                .run(System.out, System.err, "-d", dir.toString(), dir.resolve("Add.java").toString());
        byte[] bytes = Files.readAllBytes(dir.resolve("Add.class"));
        bytes[7] = 69;   // pretend a Java 25 compiler produced it
        new ClassLoader() {
            Class<?> load() { return defineClass("Add", bytes, 0, bytes.length); }
        }.load();
    }
}`, error: R`
Exception in thread "main" java.lang.UnsupportedClassVersionError: Add has been compiled by a more recent version of the Java Runtime (class file version 69.0), this version of the Java Runtime only recognizes class file versions up to 65.0`,
          why: `<p>The class loader checks the major version before anything else. A Java 21 JVM knows the bytecode rules up to version 65 and refuses anything newer, because newer files may use instructions or attributes it cannot verify. In real life this happens when a build compiles with JDK 25 but the container image ships a Java 21 runtime. The opposite direction always works: a Java 21 JVM runs classes built for 8, 11 or 17.</p>`,
          fix: R`
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("atlas");
        Files.writeString(dir.resolve("Add.java"), "public class Add {}");
        // --release 21 makes any newer JDK emit Java 21 class files and check the Java 21 API
        ToolProvider.findFirst("javac").orElseThrow()
                .run(System.out, System.err, "--release", "21", "-d", dir.toString(), dir.resolve("Add.java").toString());
        byte[] bytes = Files.readAllBytes(dir.resolve("Add.class"));
        Class<?> c = new ClassLoader() {
            Class<?> load() { return defineClass("Add", bytes, 0, bytes.length); }
        }.load();
        System.out.println("loaded " + c.getName() + ", major version " + bytes[7]);
    }
}` },
        fact: "The magic number <code>0xCAFEBABE</code> at the start of every class file was chosen by James Gosling's team in the early 1990s; Gosling has said it was a pun connected to a café the team used to visit. The JVM rejects any file that does not start with those four bytes." },

      { t: "Class loading and static initialisation",
        body: `<p>The JVM does not load every class at startup. Classes are <b>loaded lazily</b>, the first time they are needed, by a chain of <b>class loaders</b>: the bootstrap loader (core <code>java.*</code> classes), the platform loader (other JDK modules) and the application loader (your class path). Each loader first asks its parent, so your code cannot replace <code>java.lang.String</code>.</p>
<p>Loading is followed by <b>linking</b> (verify, prepare static fields with default values, resolve references) and <b>initialisation</b>, which runs the static field initialisers and <code>static { }</code> blocks in source order. Initialisation happens exactly once, on the first <b>active use</b>: creating an instance, calling a static method, or reading or writing a static field that is not a compile-time constant. The JVM guarantees this is thread-safe, which is why the "holder class" idiom gives you a lazy, thread-safe singleton for free.</p>`,
        diagram: D.flow([{ t: "Loading", s: "find bytes, define class", c: "acc" }, { t: "Verification", s: "bytecode is safe" }, { t: "Preparation", s: "statics = 0 / null" }, { t: "Resolution", s: "symbolic refs, lazily", c: "vio" }, { t: "Initialisation", s: "static blocks, once", c: "alt" }]),
        caption: "The class lifecycle. Initialisation runs on first active use, under a lock, exactly once.",
        code: { title: "Example", java: R`
public class Main {
    static class Config {
        static final String URL;
        static {
            System.out.println("Config: static initialiser runs");
            URL = "https://api.example.com";
        }
    }

    static class Unused {
        static { System.out.println("Unused: never printed"); }
    }

    public static void main(String[] args) {
        System.out.println("main starts");
        Config[] slots = new Config[3];     // an array type does not initialise Config
        System.out.println("array created, length " + slots.length);
        System.out.println(Config.URL);     // first active use: initialise now
        System.out.println(Config.URL);     // already initialised: no second run
    }
}` },
        output: R`
main starts
array created, length 3
Config: static initialiser runs
https://api.example.com
https://api.example.com`,
        works: `<p><code>Config</code> is initialised at the moment <code>Config.URL</code> is first read, not when <code>main</code> starts and not when an array of <code>Config</code> is created (the array is an instance of a different, JVM-generated class). <code>Unused</code> is never actively used, so its static block never runs.</p>`,
        steps: [
          "When <code>main</code> runs, <code>Main</code> has been initialised but its nested classes are separate class files (<code>Main$Config</code>, <code>Main$Unused</code>) and have not been touched.",
          "<code>new Config[3]</code> executes the <code>anewarray</code> instruction. It may load <code>Config</code> to build the array type, but loading is not initialising, so no static code runs.",
          "<code>Config.URL</code> compiles to <code>getstatic Main$Config.URL</code>. Before executing it the JVM checks the class state, sees \"not initialised\", takes the class's initialisation lock and runs <code>&lt;clinit&gt;</code> (the static block).",
          "<code>&lt;clinit&gt;</code> prints, assigns <code>URL</code> and the class is marked initialised. The second read finds it initialised and just reads the field.",
          "If <code>URL</code> had been a compile-time constant (<code>static final String URL = \"https://...\";</code>), javac would copy the value into <code>Main</code>'s code and <code>Config</code> would never initialise at all.",
        ],
        breaks: { t: "A static initialiser that throws", lang: "java", code: R`
public class Main {
    static class Pool {
        static final int SIZE = Integer.parseInt(System.getProperty("pool.size", "ten"));
    }

    public static void main(String[] args) {
        for (int i = 0; i < 2; i++) {
            try {
                System.out.println(Pool.SIZE);
            } catch (Throwable t) {
                System.out.println(t);
            }
        }
    }
}`, error: R`
java.lang.ExceptionInInitializerError
java.lang.NoClassDefFoundError: Could not initialize class Main$Pool`,
          why: `<p>In step 3, <code>&lt;clinit&gt;</code> throws a <code>NumberFormatException</code> ("ten" is not a number). The JVM wraps it in <code>ExceptionInInitializerError</code> and marks the class as <b>erroneous</b>. Initialisation is never retried, so every later use fails with <code>NoClassDefFoundError</code>, which is confusing because the class file is right there. In production logs the root cause is only in the <i>first</i> error, so always search for the earliest <code>ExceptionInInitializerError</code>.</p>`,
          fix: R`
public class Main {
    static class Pool {
        static final int SIZE = parseSize(System.getProperty("pool.size", "10"));

        private static int parseSize(String raw) {
            try {
                return Integer.parseInt(raw);
            } catch (NumberFormatException e) {
                return 10;   // fall back instead of poisoning the class forever
            }
        }
    }

    public static void main(String[] args) {
        System.out.println(Pool.SIZE);
    }
}` },
        warn: "Keep static initialisers trivial. Reading files, calling services or parsing configuration in a static block turns a recoverable error into a class that can never be used again in that JVM." },

      { t: "Single-file programs, JShell and project layout",
        body: `<p>Source-file mode (<code>java Main.java</code>, Java 11+) compiles exactly one file in memory. That file may contain several top-level classes; the <b>first</b> top-level class must declare <code>main</code>, and the others must not be <code>public</code>. It is ideal for scripts, examples and experiments. <b>JShell</b> goes further: you type statements and expressions and see results immediately, with no class or <code>main</code> at all.</p>
<p>Real projects use the <b>standard directory layout</b> that Maven introduced and Gradle adopted: <code>src/main/java</code> for code, <code>src/main/resources</code> for configuration, <code>src/test/java</code> for tests, and one directory per package (<code>com/acme/search/Ranker.java</code> declares <code>package com.acme.search;</code>). Packages are namespaces and an access boundary: members with no modifier are visible only inside their package.</p>`,
        syntax: R`
// Java 25 (final in JEP 512): a compact source file needs no class declaration
void main() {
    IO.println("Hello from a compact source file");
}

// JShell session (Java 9+)
// jshell> var tokens = List.of("java", "runs", "here")
// tokens ==> [java, runs, here]
// jshell> tokens.size() * 2
// $2 ==> 6`, lang: "java",
        code: { title: "Example", java: R`
import java.util.List;

public class Main {
    public static void main(String[] args) {
        var tokenizer = new Tokenizer();
        List<String> tokens = tokenizer.split("Java runs on the JVM");
        System.out.println(tokens + " -> " + tokens.size() + " tokens");
    }
}

class Tokenizer {    // a second top-level class in the same file: not public
    List<String> split(String text) {
        return List.of(text.toLowerCase().split("\\s+"));
    }
}` },
        output: R`
[java, runs, on, the, jvm] -> 5 tokens`,
        works: R`<p>Both classes are in the one file the launcher compiles, so <code>Main</code> can see <code>Tokenizer</code>. They are in the same (unnamed) package, so the package-private class and method are accessible. The string literal <code>"\\s+"</code> in the source is the regular expression <code>\s+</code> at run time: one or more whitespace characters.</p>`,
        steps: [
          "The launcher reads <code>Main.java</code> and compiles it in memory with the same compiler <code>javac</code> uses.",
          "Each top-level class becomes its own class (<code>Main</code>, <code>Tokenizer</code>), held by a special in-memory class loader.",
          "The launcher picks the <b>first</b> top-level class in the file and calls its <code>main</code>.",
          "<code>new Tokenizer()</code> triggers loading and initialisation of <code>Tokenizer</code>; <code>split</code> returns an immutable list built by <code>List.of</code>.",
        ],
        breaks: { t: "Splitting a single-file program across two files", lang: "java", code: R`
import java.util.List;

public class Main {
    public static void main(String[] args) {
        var tokenizer = new Tokenizer();    // Tokenizer lives in Tokenizer.java next to this file
        List<String> tokens = tokenizer.split("Java runs on the JVM");
        System.out.println(tokens.size());
    }
}`, error: R`
Main.java:5: error: cannot find symbol
        var tokenizer = new Tokenizer();    // Tokenizer lives in Tokenizer.java next to this file
                            ^
  symbol:   class Tokenizer`,
          why: `<p>In Java 21, source-file mode compiles <b>only</b> the file you name (step 1). It does not look for <code>Tokenizer.java</code> in the same directory, so the compiler cannot resolve the name. Java 22 added multi-file source programs (JEP 458), but on Java 21 you either keep everything in one file or compile the directory with <code>javac</code> or a build tool.</p>`,
          fix: R`
import java.util.List;

public class Main {
    public static void main(String[] args) {
        var tokenizer = new Tokenizer();
        System.out.println(tokenizer.split("Java runs on the JVM").size());
    }
}

class Tokenizer {
    List<String> split(String text) {
        return List.of(text.toLowerCase().split("\\s+"));
    }
}` },
        tip: "With a build tool, the package and directory must match: <code>package com.acme.search;</code> belongs in <code>src/main/java/com/acme/search/</code>, and a public class must live in a file with the same name." },
    ],
    scenario: `<p>An inference gateway team upgrades its build machines to JDK 25 but forgets the Docker base image, which still ships a Java 21 runtime. The service builds fine, then crashes on start with <code>UnsupportedClassVersionError ... class file version 69.0</code>. The fix is two lines: set <code>maven.compiler.release</code> (or Gradle's toolchain) to the runtime version so the compiler emits class files and checks APIs for Java 21, and pin the runtime image to the same LTS release. A week later a second incident shows <code>NoClassDefFoundError: Could not initialize class ModelRegistry</code> on every request; the first error in the log is an <code>ExceptionInInitializerError</code> caused by a static block that read a missing environment variable. Moving that code into an explicit startup method made the failure visible and recoverable.</p>`,
    pitfalls: [
      "Compiling with a newer JDK than the production runtime without <code>--release</code>, which produces <code>UnsupportedClassVersionError</code> at startup.",
      "Doing real work (I/O, parsing, network calls) in static initialisers, which turns one failure into a permanently unusable class.",
      "Reading only the last <code>NoClassDefFoundError</code> in a log instead of the first <code>ExceptionInInitializerError</code> that holds the cause.",
      "Expecting <code>java Main.java</code> on Java 21 to compile sibling source files; it compiles exactly one file.",
      "Benchmarking code by timing its first few calls, which measures the interpreter and JIT warm-up rather than steady-state speed.",
    ],
    why: [
      ["Why compile to bytecode instead of straight to machine code?", "Bytecode is portable and verifiable: one artifact runs on every OS and CPU, the JVM can check it is type-safe before running it, and the JIT can optimise for the actual CPU and the actual run-time behaviour (which branches are taken, which types appear), something an ahead-of-time compiler has to guess."],
      ["Why are classes loaded and initialised lazily?", "Startup stays fast and memory small because only classes that are used get loaded, and initialisation order follows real use. The cost is that static initialiser errors surface at first use, possibly deep inside a request."],
      ["Why does --release matter more than --source/--target?", "--release N also compiles against the Java N API signatures, so the compiler rejects calls to methods that do not exist in that release. --target alone would happily emit old class files that call new methods and fail at run time with NoSuchMethodError."],
    ],
    recall: [
      ["What is the difference between the JDK and the JVM?", "The JVM executes bytecode; the JDK is the JVM plus the class library and tools such as javac, jshell, javap, jar and jlink."],
      ["What major class file version does Java 21 produce?", "65 (feature release plus 44). Java 17 is 61, Java 25 is 69."],
      ["When is a class initialised?", "On first active use: creating an instance, calling a static method, or using a non-constant static field. Exactly once, thread-safely."],
      ["What does java Main.java do on Java 21?", "Compiles that one file in memory and runs the first top-level class's main, without writing class files."],
      ["Which Java versions are LTS?", "8, 11, 17, 21 and 25 (a new LTS every two years since 17)."],
      ["What does iadd do?", "Pops two ints from the operand stack, adds them with 32-bit wrap-around and pushes the result."],
    ],
    quiz: [
      { q: "What does javac produce from Main.java?", choices: ["Native machine code for the current CPU", "A Main.class file containing bytecode for the JVM", "An executable that bundles the JVM", "A Main.jar file"], answer: 1, explain: "javac compiles to platform-independent bytecode in .class files. Machine code is produced later by the JIT inside the JVM, and jars are made by the jar tool or a build tool." },
      { q: "What does this program print?", lang: "java", code: R`
public class Main {
    static class A {
        static final int X = 1;
        static { System.out.print("init "); }
    }
    public static void main(String[] args) {
        System.out.print(A.X + " ");
        System.out.println("done");
    }
}`, choices: ["init 1 done", "1 done", "1 init done", "init done"], answer: 1, explain: "A.X is a compile-time constant (static final int with a constant initialiser), so javac copies the value 1 into Main. A is never initialised and its static block never runs." },
      { q: "A service built with JDK 25 fails on a Java 21 server with UnsupportedClassVersionError. What is the cleanest fix?", choices: ["Add -Xverify:none to the java command", "Compile with --release 21 (or upgrade the runtime to 25)", "Rename the class files", "Increase the heap size"], answer: 1, explain: "The class files are version 69 and the Java 21 JVM accepts up to 65. Compiling with --release 21 emits version 65 and checks the Java 21 API; upgrading the runtime also works." },
      { q: "After a static initialiser throws, what happens on the next use of that class?", choices: ["The initialiser runs again", "The class is reloaded from disk", "NoClassDefFoundError: Could not initialize class", "The fields keep their default values and the program continues"], answer: 2, explain: "The class is marked erroneous after ExceptionInInitializerError. Initialisation is never retried, so every later use throws NoClassDefFoundError." },
    ],
  },

  /* ------------------------------------------------------------------ 2 */
  {
    id: "types", title: "Types and values: primitives, references, strings and numbers",
    lead: "Exactly what a variable holds, where it lives, and why == sometimes lies: primitives and references, boxing and the Integer cache, the string pool, overflow, floating point and BigDecimal.",
    body: `<p>Java has two kinds of types. The eight <b>primitive types</b> hold a value directly: <code>byte</code> (8 bits), <code>short</code> (16), <code>int</code> (32), <code>long</code> (64), <code>float</code> (32-bit IEEE 754), <code>double</code> (64-bit IEEE 754), <code>char</code> (a 16-bit UTF-16 code unit) and <code>boolean</code>. Every other type is a <b>reference type</b>: the variable holds a reference (a pointer the JVM manages) to an object on the heap, or <code>null</code>.</p>
<p>Java is <b>statically typed</b>: every variable has a type fixed at compile time. Since Java 10, <code>var</code> lets the compiler infer the type of a local variable from its initialiser. The variable is still statically typed; you just do not write the type. <code>var</code> works only for local variables with an initialiser, not for fields, parameters or return types.</p>`,
    sections: [
      { t: "Primitives, references, the stack and the heap",
        body: `<p>Each thread has a <b>stack</b> of frames, one per method call. A frame holds that call's local variables. A primitive local lives directly in the frame. An object always lives on the <b>heap</b>, and a local variable of reference type holds only a reference to it. Assignment copies what the variable holds: for a primitive, the value; for a reference, the reference. So two variables can point to one object, and a change made through one is visible through the other.</p>`,
        syntax: R`
int count = 3;                 // primitive: the value 3 is in the variable
int[] scores = {90, 85};       // reference: the variable points to an array on the heap
var names = new ArrayList<String>();   // var: inferred type ArrayList<String>
long big = 3_000_000_000L;     // L suffix for long literals, _ for readability
double ratio = 0.75;  float f = 0.75f;  char c = 'A';  boolean ok = true;`, lang: "java",
        diagram: D.raw(`<svg viewBox="0 0 560 190" role="img" aria-label="stack and heap">
<rect x="20" y="20" width="210" height="150" rx="10" class="dg-box"/><text x="125" y="38" class="dg-sub" text-anchor="middle">stack frame of main</text>
<rect x="40" y="52" width="170" height="30" rx="6" class="dg-box acc"/><text x="125" y="67" class="dg-text" text-anchor="middle" dominant-baseline="middle">a = 5    b = 5</text>
<rect x="40" y="92" width="170" height="30" rx="6" class="dg-box vio"/><text x="125" y="107" class="dg-text" text-anchor="middle" dominant-baseline="middle">xs = ref</text>
<rect x="40" y="130" width="170" height="30" rx="6" class="dg-box vio"/><text x="125" y="145" class="dg-text" text-anchor="middle" dominant-baseline="middle">ys = ref</text>
<rect x="330" y="70" width="210" height="64" rx="10" class="dg-box alt"/><text x="435" y="92" class="dg-sub" text-anchor="middle">heap</text><text x="435" y="114" class="dg-text" text-anchor="middle" dominant-baseline="middle">int[] {99, 2, 3}</text>
<path d="M210,107 L326,98 M210,145 L326,112" class="dg-arrow"/></svg>`),
        caption: "Primitives are copied by value. xs and ys hold two copies of one reference to one array.",
        code: { title: "Example", java: R`
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int a = 5;
        int b = a;          // copies the value 5
        b++;
        System.out.println("a=" + a + " b=" + b);

        int[] xs = {1, 2, 3};
        int[] ys = xs;      // copies the reference, not the array
        ys[0] = 99;
        System.out.println("xs=" + Arrays.toString(xs) + " same object: " + (xs == ys));

        int[] copy = xs.clone();   // a new array with the same contents
        copy[1] = -1;
        System.out.println("xs=" + Arrays.toString(xs) + " copy=" + Arrays.toString(copy));
    }
}` },
        output: R`
a=5 b=6
xs=[99, 2, 3] same object: true
xs=[99, 2, 3] copy=[99, -1, 3]`,
        works: `<p><code>b = a</code> copies the 32-bit value, so incrementing <code>b</code> cannot touch <code>a</code>. <code>ys = xs</code> copies a reference, so both names reach the same array object, and <code>==</code> on references compares identity (are these the same object?), which is <code>true</code>. <code>clone()</code> allocates a second array, so the copy is independent.</p>`,
        steps: [
          "The frame of <code>main</code> gets slots for <code>a</code>, <code>b</code>, <code>xs</code>, <code>ys</code> and <code>copy</code>. Bytecode <code>istore</code> writes ints into slots; <code>astore</code> writes references.",
          "<code>{1, 2, 3}</code> compiles to <code>newarray int</code>: the JVM allocates the array on the heap (usually in a thread-local allocation buffer, so it is a pointer bump) and zero-fills it, then stores the three values.",
          "<code>ys[0] = 99</code> loads the reference from <code>ys</code> and writes element 0 of the object it points to, the same object <code>xs</code> points to.",
          "<code>xs == ys</code> compiles to <code>if_acmpne</code>: it compares the two references, not the contents.",
          "When no variable refers to an array any more it becomes unreachable, and the garbage collector reclaims it later. Java has no <code>free</code>.",
        ],
        breaks: { t: "Comparing arrays with == or equals", lang: "java", code: R`
public class Main {
    public static void main(String[] args) {
        int[] expected = {1, 2, 3};
        int[] actual = {1, 2, 3};
        System.out.println(expected == actual);
        System.out.println(expected.equals(actual));
    }
}`, error: R`
false
false`,
          why: `<p>The two literals allocate two separate arrays, so <code>==</code> (identity) is false. Arrays do not override <code>equals</code>; they inherit <code>Object.equals</code>, which is also an identity check. Neither compares the contents. Tests that compare arrays with <code>assertEquals</code> fail for the same reason.</p>`,
          fix: R`
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] expected = {1, 2, 3};
        int[] actual = {1, 2, 3};
        System.out.println(Arrays.equals(expected, actual));        // element by element
        System.out.println(Arrays.deepEquals(new int[][]{expected}, new int[][]{actual}));   // nested arrays
    }
}` },
        tip: "Java always passes and assigns by value. For references, the value that is copied is the reference itself. Chapter 3 shows what that means for method parameters." },

      { t: "Wrapper types, autoboxing and the Integer cache",
        body: `<p>Collections and generics hold only objects, so every primitive has a <b>wrapper class</b>: <code>Integer</code>, <code>Long</code>, <code>Double</code>, <code>Boolean</code>, <code>Character</code> and so on. The compiler converts automatically: <b>autoboxing</b> turns <code>int</code> into <code>Integer</code> by calling <code>Integer.valueOf</code>, and <b>unboxing</b> calls <code>intValue()</code>. <code>Integer.valueOf</code> returns a cached object for values from -128 to 127 (the cache size can be raised with a JVM flag but never lowered), and a new object outside that range. That is why <code>==</code> on boxed numbers appears to work for small values and fails for larger ones.</p>`,
        code: { title: "Example", java: R`
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Integer a = 127, b = 127;      // autoboxing: Integer.valueOf(127)
        Integer c = 128, d = 128;
        System.out.println("127 == 127: " + (a == b));
        System.out.println("128 == 128: " + (c == d));
        System.out.println("128 equals 128: " + c.equals(d));

        List<Integer> latencies = List.of(120, 340, 95);   // each int is boxed
        int total = 0;
        for (int ms : latencies) total += ms;              // each Integer is unboxed
        System.out.println("total ms: " + total);
    }
}` },
        output: R`
127 == 127: true
128 == 128: false
128 equals 128: true
total ms: 555`,
        works: `<p><code>a</code> and <code>b</code> both come from <code>Integer.valueOf(127)</code>, which returns the same cached object, so identity comparison is true. 128 is outside the default cache, so <code>c</code> and <code>d</code> are two different objects with equal values: <code>==</code> is false, <code>equals</code> is true.</p>`,
        steps: [
          "javac sees an <code>int</code> literal assigned to an <code>Integer</code> and inserts a call: <code>invokestatic Integer.valueOf(I)</code>.",
          "<code>valueOf</code> checks whether the value is in the range of the <code>IntegerCache</code> (by default -128 to 127). If yes, it returns the pre-built object from an array; otherwise it allocates a <code>new Integer</code>.",
          "<code>a == b</code> on two <code>Integer</code> references compiles to a reference comparison (<code>if_acmpne</code>). No unboxing happens, because both operands are references.",
          "In the loop, <code>int ms</code> receives each element through <code>intValue()</code>. If an element were <code>null</code>, this call would throw <code>NullPointerException</code>.",
        ],
        breaks: { t: "Unboxing a null from a map", lang: "java", code: R`
import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> tokensUsed = new HashMap<>();
        tokensUsed.put("alice", 1200);
        int bob = tokensUsed.get("bob");
        System.out.println(bob);
    }
}`, error: R`
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "java.lang.Integer.intValue()" because the return value of "java.util.Map.get(Object)" is null`,
          why: `<p><code>get</code> returns <code>null</code> for a missing key. Assigning that to an <code>int</code> makes javac insert <code>intValue()</code> (step 4), and calling a method on <code>null</code> throws. The detailed message comes from <b>helpful NullPointerExceptions</b> (JEP 358, on by default since Java 15), which analyse the bytecode to tell you which expression was null.</p>`,
          fix: R`
import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> tokensUsed = new HashMap<>();
        tokensUsed.put("alice", 1200);
        int bob = tokensUsed.getOrDefault("bob", 0);
        tokensUsed.merge("bob", 300, Integer::sum);   // add without get-then-put
        System.out.println(bob + " then " + tokensUsed.get("bob"));
    }
}` },
        warn: "Never compare boxed numbers with <code>==</code>. Use <code>equals</code>, or unbox first. Code that passes tests with small IDs and fails in production with large ones is a classic symptom." },

      { t: "Strings: immutability and the string pool",
        body: `<p>A <code>String</code> is an <b>immutable</b> sequence of UTF-16 characters. Methods like <code>toUpperCase</code>, <code>replace</code> and <code>trim</code> never change a string; they return a new one. Immutability makes strings safe to share between threads, safe as map keys (the hash code can be cached), and safe to pass to security checks.</p>
<p>String <b>literals</b> are stored in the <b>string pool</b>: every occurrence of the literal <code>"quit"</code> in loaded classes refers to the same object. Constant expressions such as <code>"qu" + "it"</code> are folded by the compiler into one literal. Strings built at run time (concatenation with variables, <code>new String</code>, reading input) are new objects unless you call <code>intern()</code>. Since Java 9, strings that contain only Latin-1 characters are stored with one byte per character (<b>compact strings</b>, JEP 254).</p>`,
        code: { title: "Example", java: R`
public class Main {
    public static void main(String[] args) {
        String a = "quit";
        String b = "quit";
        String c = "qu" + "it";            // constant expression: folded at compile time
        String suffix = "it";
        String d = "qu" + suffix;          // built at run time
        String e = d.intern();             // look up (or add) the pooled copy

        System.out.println("a == b: " + (a == b));
        System.out.println("a == c: " + (a == c));
        System.out.println("a == d: " + (a == d));
        System.out.println("a.equals(d): " + a.equals(d));
        System.out.println("a == e: " + (a == e));

        String upper = a.toUpperCase();
        System.out.println(a + " " + upper);  // the original is unchanged
    }
}` },
        output: R`
a == b: true
a == c: true
a == d: false
a.equals(d): true
a == e: true
quit QUIT`,
        works: `<p><code>a</code>, <code>b</code> and <code>c</code> all refer to the single pooled <code>"quit"</code> object. <code>d</code> is assembled at run time because <code>suffix</code> is not a constant variable, so it is a new object with the same characters: <code>==</code> is false and <code>equals</code> is true. <code>intern()</code> returns the pooled object.</p>`,
        steps: [
          "javac stores <code>\"quit\"</code> once in the class's constant pool. <code>\"qu\" + \"it\"</code> is a constant expression, so javac folds it to the same constant.",
          "At run time, the first <code>ldc \"quit\"</code> instruction resolves the constant to a <code>String</code> object in the JVM-wide string table; every later <code>ldc</code> of an equal literal returns that same object.",
          "<code>\"qu\" + suffix</code> compiles (since Java 9) to an <code>invokedynamic</code> call to <code>StringConcatFactory</code>, which allocates a new <code>String</code> on the heap.",
          "<code>equals</code> compares length and characters; <code>==</code> compares references. <code>intern()</code> looks the characters up in the string table and returns the canonical object.",
          "If <code>suffix</code> were declared <code>final String suffix = \"it\";</code>, it would be a constant variable, the whole expression would be folded, and <code>a == d</code> would be true.",
        ],
        breaks: { t: "Comparing user input with ==", lang: "java", code: R`
public class Main {
    public static void main(String[] args) {
        String command = new StringBuilder("tiuq").reverse().toString();   // like text read from a socket
        if (command == "quit") {
            System.out.println("shutting down");
        } else {
            System.out.println("unknown command: " + command);
        }
    }
}`, error: R`
unknown command: quit`,
          why: `<p>Input read at run time is never the pooled literal object (step 3). The characters are equal but the references are not, so <code>==</code> takes the wrong branch. It may even appear to work in a quick test that uses literals on both sides, which is what makes this bug survive code review.</p>`,
          fix: R`
public class Main {
    public static void main(String[] args) {
        String command = new StringBuilder("tiuq").reverse().toString();
        if ("quit".equals(command)) {          // literal first: also safe when command is null
            System.out.println("shutting down");
        } else {
            System.out.println("unknown command: " + command);
        }
    }
}` },
        fact: "Since Java 7 the string pool lives in the ordinary heap, not in the old fixed-size PermGen area, so pooled strings that are no longer referenced can be garbage collected. Java 9 also made string concatenation use <code>invokedynamic</code> (JEP 280), so the JVM can choose the concatenation strategy at run time without recompiling your code." },

      { t: "StringBuilder: building text efficiently",
        body: `<p>Because strings are immutable, building a long string with <code>+=</code> in a loop creates a new string (and copies all the characters so far) on every iteration: quadratic work. <code>StringBuilder</code> is a <b>mutable</b> buffer that grows by doubling its capacity, so appending is amortised constant time. Use it when you build text in a loop, such as a CSV export or a prompt assembled from many chunks. For a single expression like <code>"id=" + id + ", name=" + name</code>, plain <code>+</code> is fine and just as fast. <code>StringBuffer</code> is the older, synchronised version; there is rarely a reason to use it.</p>`,
        code: { title: "Example", java: R`
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> chunks = List.of("Java is fast.", "The JIT compiles hot code.", "GC frees memory.");
        StringBuilder prompt = new StringBuilder("Context:\n");
        for (int i = 0; i < chunks.size(); i++) {
            prompt.append('[').append(i + 1).append("] ").append(chunks.get(i)).append('\n');
        }
        prompt.append("Question: what does the JIT do?");
        System.out.println(prompt);
        System.out.println("length=" + prompt.length());

        String csv = String.join(",", List.of("id", "name", "score"));   // join helpers use a builder inside
        System.out.println(csv);
    }
}` },
        output: R`
Context:
[1] Java is fast.
[2] The JIT compiles hot code.
[3] GC frees memory.
Question: what does the JIT do?
length=110
id,name,score`,
        works: `<p>Every <code>append</code> writes into the builder's internal array and returns the same builder, which is why calls can be chained. The characters are copied into a <code>String</code> only once, when <code>println</code> calls <code>toString()</code>.</p>`,
        steps: [
          "<code>new StringBuilder(\"Context:\\n\")</code> allocates a byte array with room for the initial text plus 16 more characters.",
          "Each <code>append</code> checks capacity. If the array is full, it allocates a new one of roughly double the size and copies the old contents once (amortised O(1) per character).",
          "<code>append(int)</code> writes the digits directly into the buffer with no temporary <code>String</code>.",
          "<code>toString()</code> copies the used part of the buffer into a new immutable <code>String</code>; later changes to the builder cannot affect it.",
        ],
        breaks: { t: "StringBuilder does not compare contents with equals", lang: "java", code: R`
public class Main {
    public static void main(String[] args) {
        StringBuilder a = new StringBuilder("gpt");
        StringBuilder b = new StringBuilder("gpt");
        System.out.println(a.equals(b));
    }
}`, error: R`
false`,
          why: `<p><code>StringBuilder</code> is mutable, so it does not override <code>equals</code> or <code>hashCode</code>: a value that can change would break hash-based collections. It inherits <code>Object.equals</code>, which compares identity. Two builders with the same text are still two objects.</p>`,
          fix: R`
public class Main {
    public static void main(String[] args) {
        StringBuilder a = new StringBuilder("gpt");
        StringBuilder b = new StringBuilder("gpt");
        System.out.println(a.toString().equals(b.toString()));
        System.out.println(a.compareTo(b) == 0);          // StringBuilder is Comparable since Java 11
        System.out.println(CharSequence.compare(a, b) == 0);
    }
}` } },

      { t: "Integer overflow: arithmetic wraps silently",
        body: `<p>Integer arithmetic in Java is <b>two's complement with wrap-around</b>. An <code>int</code> holds -2,147,483,648 to 2,147,483,647; adding 1 to the maximum gives the minimum, with no exception. The type of an arithmetic expression is decided by its operands, not by the variable you store it in: <code>int * int</code> is computed in 32 bits even if you assign the result to a <code>long</code>. When overflow would be a bug, use <code>Math.addExact</code>, <code>multiplyExact</code> and friends, which throw <code>ArithmeticException</code>, or use <code>long</code> or <code>BigInteger</code>.</p>`,
        code: { title: "Example", java: R`
public class Main {
    public static void main(String[] args) {
        int max = Integer.MAX_VALUE;
        System.out.println(max + " + 1 = " + (max + 1));
        System.out.println("abs(MIN_VALUE) = " + Math.abs(Integer.MIN_VALUE));

        long thirtyDaysMs = 30L * 24 * 60 * 60 * 1000;   // L makes the first operand long
        System.out.println("30 days in ms: " + thirtyDaysMs);

        try {
            Math.multiplyExact(1 << 20, 1 << 12);
        } catch (ArithmeticException e) {
            System.out.println("caught: " + e.getMessage());
        }
        System.out.println("7 / 2 = " + (7 / 2) + ", -7 / 2 = " + (-7 / 2) + ", -7 % 2 = " + (-7 % 2));
    }
}` },
        output: R`
2147483647 + 1 = -2147483648
abs(MIN_VALUE) = -2147483648
30 days in ms: 2592000000
caught: integer overflow
7 / 2 = 3, -7 / 2 = -3, -7 % 2 = -1`,
        works: `<p>The CPU adds the bit patterns and drops any carry out of bit 31, so <code>0x7FFFFFFF + 1</code> becomes <code>0x80000000</code>, which is the most negative int. <code>Math.abs(MIN_VALUE)</code> overflows the same way because +2,147,483,648 is not representable. Integer division truncates toward zero, and the remainder takes the sign of the dividend.</p>`,
        steps: [
          "javac types <code>max + 1</code> as <code>int</code> because both operands are <code>int</code>, and emits <code>iadd</code>.",
          "<code>iadd</code> is specified to return the low 32 bits of the true result: no flag, no exception.",
          "In <code>30L * 24 * 60 * 60 * 1000</code> the first operand is <code>long</code>, so each multiplication is promoted to 64-bit <code>lmul</code>, left to right.",
          "<code>Math.multiplyExact</code> computes the product and checks whether it fits; the JIT turns it into a multiply plus a check of the CPU's overflow flag, then throws <code>ArithmeticException(\"integer overflow\")</code>.",
        ],
        breaks: { t: "The 30-day cache expiry that went negative", lang: "java", code: R`
public class Main {
    public static void main(String[] args) {
        long ttlMs = 30 * 24 * 60 * 60 * 1000;   // all int operands: computed in 32 bits
        System.out.println("TTL ms: " + ttlMs);
    }
}`, error: R`
TTL ms: -1702967296`,
          why: `<p>Storing into a <code>long</code> does not change how the right-hand side is computed (step 1). The product 2,592,000,000 exceeds <code>Integer.MAX_VALUE</code>, so it wraps to a negative number before it is widened to <code>long</code>. A cache using this TTL would expire every entry immediately.</p>`,
          fix: R`
import java.time.Duration;

public class Main {
    public static void main(String[] args) {
        long ttlMs = 30L * 24 * 60 * 60 * 1000;
        long viaDuration = Duration.ofDays(30).toMillis();   // clearer, and checked
        System.out.println("TTL ms: " + ttlMs + " " + (ttlMs == viaDuration));
    }
}` } },

      { t: "Floating point and BigDecimal",
        body: `<p><code>double</code> and <code>float</code> are binary IEEE 754 floating-point numbers. Most decimal fractions, including 0.1, have no exact binary representation, so every operation rounds to the nearest representable value. That is fine for measurements, ML features and scores, and wrong for money. Special values follow IEEE rules: dividing a non-zero double by zero gives <code>Infinity</code>, <code>0.0 / 0.0</code> gives <code>NaN</code>, and <code>NaN</code> is not equal to anything, including itself.</p>
<p><code>BigDecimal</code> stores an arbitrary-precision integer plus a decimal <b>scale</b>, so 0.1 is exactly 1 with scale 1. Construct it from a <code>String</code> or with <code>BigDecimal.valueOf(double)</code>, and say how to round when dividing.</p>`,
        code: { title: "Example", java: R`
import java.math.BigDecimal;
import java.math.RoundingMode;

public class Main {
    public static void main(String[] args) {
        System.out.println(0.1 + 0.2);
        System.out.println(0.1 + 0.2 == 0.3);
        System.out.println(Math.abs((0.1 + 0.2) - 0.3) < 1e-9);    // compare with a tolerance
        System.out.println(1.0 / 0 + " " + (0.0 / 0.0) + " " + (Double.NaN == Double.NaN));

        BigDecimal price = new BigDecimal("0.10");
        BigDecimal total = price.add(new BigDecimal("0.20"));
        System.out.println(total + " equalsByValue: " + (total.compareTo(new BigDecimal("0.3")) == 0));
        BigDecimal perToken = new BigDecimal("1.00").divide(new BigDecimal("3"), 4, RoundingMode.HALF_EVEN);
        System.out.println(perToken);
    }
}` },
        output: R`
0.30000000000000004
false
true
Infinity NaN false
0.30 equalsByValue: true
0.3333`,
        works: `<p>0.1 and 0.2 are each stored as the nearest binary fraction, slightly off; their rounded sum is the double just above 0.3, which prints as <code>0.30000000000000004</code>. <code>BigDecimal</code> does decimal arithmetic on unscaled integers (10 + 20 = 30 with scale 2), so the result is exact. <code>compareTo</code> compares numeric value; <code>equals</code> would also compare the scale.</p>`,
        steps: [
          "The literal <code>0.1</code> is converted by javac to the nearest 64-bit double: 0.1000000000000000055511151231257827... The error is about 5.5e-18.",
          "<code>dadd</code> adds the two doubles and rounds the exact sum to the nearest double (round half to even). The nearest double to the true sum is not the same double as the literal <code>0.3</code>.",
          "<code>Double.toString</code> prints the shortest decimal string that converts back to the same double, which reveals the difference.",
          "<code>new BigDecimal(\"0.10\")</code> parses the text into unscaled value 10 and scale 2; <code>add</code> aligns scales and adds integers exactly.",
          "<code>divide</code> without a scale throws for 1/3 (a non-terminating decimal), so you pass a scale and a <code>RoundingMode</code>.",
        ],
        breaks: { t: "Building a BigDecimal from a double", lang: "java", code: R`
import java.math.BigDecimal;

public class Main {
    public static void main(String[] args) {
        BigDecimal fee = new BigDecimal(0.1);
        System.out.println(fee);
        System.out.println(new BigDecimal("2.0").equals(new BigDecimal("2.00")));
    }
}`, error: R`
0.1000000000000000055511151231257827021181583404541015625
false`,
          why: `<p>By the time the constructor runs, the literal is already the inexact double from step 1, and <code>new BigDecimal(double)</code> faithfully converts that binary value, all 55 digits of it. Separately, <code>equals</code> treats 2.0 (scale 1) and 2.00 (scale 2) as different, which surprises code that puts BigDecimals in a <code>HashSet</code>.</p>`,
          fix: R`
import java.math.BigDecimal;

public class Main {
    public static void main(String[] args) {
        BigDecimal fee = new BigDecimal("0.1");              // exact
        BigDecimal alsoFee = BigDecimal.valueOf(0.1);        // uses Double.toString: "0.1"
        System.out.println(fee + " " + alsoFee + " " + fee.equals(alsoFee));
        System.out.println(new BigDecimal("2.0").compareTo(new BigDecimal("2.00")) == 0);
        System.out.println(new BigDecimal("2.00").stripTrailingZeros());
    }
}` },
        tip: "For money, store integer minor units (cents as <code>long</code>) or <code>BigDecimal</code>; never <code>double</code>. For ML scores and embeddings, <code>float</code> and <code>double</code> are right; compare them with a tolerance." },
    ],
    scenario: `<p>A billing service for an LLM API charges per thousand tokens. The first version stored prices as <code>double</code> and summed millions of small charges; monthly invoices drifted by a few cents from the usage dashboard, and finance noticed. A second bug: the rate-limit window was computed as <code>days * 24 * 60 * 60 * 1000</code> with <code>int</code> days, which overflowed for windows longer than 24 days. A third: customer IDs were compared as <code>Integer</code> with <code>==</code>, which passed every test (IDs under 128) and failed for real customers. The rewrite stores amounts as <code>BigDecimal</code> created from strings, divides with an explicit <code>RoundingMode</code>, uses <code>Duration</code> for time arithmetic and compares IDs with <code>equals</code>.</p>`,
    pitfalls: [
      "Comparing <code>Integer</code>, <code>Long</code> or <code>String</code> values with <code>==</code> instead of <code>equals</code>.",
      "Unboxing a possibly-null wrapper (a map lookup, a nullable database column) into a primitive.",
      "Computing a large product in <code>int</code> and assigning it to a <code>long</code>, which overflows before widening.",
      "Using <code>double</code> for money, or <code>new BigDecimal(0.1)</code> instead of <code>new BigDecimal(\"0.1\")</code>.",
      "Concatenating strings with <code>+=</code> inside a large loop instead of using <code>StringBuilder</code>.",
      "Writing <code>var list = new ArrayList&lt;&gt;();</code>, which infers <code>ArrayList&lt;Object&gt;</code> because the diamond has nothing to infer from.",
    ],
    why: [
      ["Why does Java have both primitives and wrapper classes?", "Primitives are fast and compact (an int is 4 bytes in a register or array), but generics and collections work only with objects. Wrappers bridge the two. Project Valhalla is working toward value classes that would narrow this gap, but in Java 21 and 25 the split still exists."],
      ["Why are strings immutable?", "So they can be shared freely between threads and data structures, used safely as hash keys (the hash code is cached), pooled, and passed to security-sensitive code without the risk that someone changes them afterwards."],
      ["Why does 0.1 + 0.2 not equal 0.3?", "0.1, 0.2 and 0.3 cannot be represented exactly in binary floating point. Each literal is rounded to the nearest double, and the rounded sum of the first two is a different double from the rounded 0.3."],
    ],
    recall: [
      ["What range does Integer.valueOf cache by default?", "-128 to 127."],
      ["What does == compare for references?", "Identity: whether both refer to the same object."],
      ["When is a string concatenation folded into one pooled literal?", "When all operands are compile-time constants (literals or final variables initialised with constants)."],
      ["What does Integer.MAX_VALUE + 1 evaluate to?", "Integer.MIN_VALUE (-2147483648): int arithmetic wraps silently."],
      ["How should you construct a BigDecimal for 0.1?", "new BigDecimal(\"0.1\") or BigDecimal.valueOf(0.1), never new BigDecimal(0.1)."],
      ["What does var infer from new ArrayList&lt;&gt;()?", "ArrayList&lt;Object&gt;, because the diamond has no target type to infer from."],
    ],
    quiz: [
      { q: "What does this print?", lang: "java", code: R`
Integer a = 1000, b = 1000;
int c = 1000;
System.out.println((a == b) + " " + (a == c));`, choices: ["true true", "false false", "false true", "true false"], answer: 2, explain: "a and b are two different Integer objects (1000 is outside the cache), so a == b compares references and is false. In a == c one operand is a primitive int, so a is unboxed and the values are compared: true." },
      { q: "What does this print?", lang: "java", code: R`
long x = 1_000_000 * 1_000_000;
System.out.println(x);`, choices: ["1000000000000", "-727379968", "0", "It does not compile"], answer: 1, explain: "Both literals are int, so the multiplication is done in 32 bits and wraps before the result is widened to long. Writing 1_000_000L would give 1000000000000." },
      { q: "What does this print?", lang: "java", code: R`
String s = "ab";
String t = "a";
String u = t + "b";
final String v = "a";
String w = v + "b";
System.out.println((s == u) + " " + (s == w));`, choices: ["true true", "false false", "false true", "true false"], answer: 2, explain: "t is not a constant variable, so t + \"b\" is built at run time as a new object. v is a final variable initialised with a constant, so v + \"b\" is a constant expression folded to the pooled \"ab\"." },
      { q: "Which is the right way to represent a price of 19.99 for exact arithmetic?", choices: ["double price = 19.99;", "new BigDecimal(19.99)", "new BigDecimal(\"19.99\")", "float price = 19.99f;"], answer: 2, explain: "The String constructor gives exactly 1999 with scale 2. The double constructor captures the binary approximation of 19.99, and float and double cannot represent it exactly." },
    ],
  },

  /* ------------------------------------------------------------------ 3 */
  {
    id: "control-methods", title: "Control flow and methods: switch, patterns, parameters and the call stack",
    lead: "Modern Java control flow (switch expressions, pattern matching, record patterns) and the precise rules for calling methods: pass-by-value, overload resolution, varargs and recursion.",
    body: `<p>Java's classic control flow (<code>if</code>, <code>for</code>, <code>while</code>, <code>do</code>, <code>break</code>, <code>continue</code>) works as in C. Since Java 14 the language has grown a much richer <code>switch</code>: it can be an <b>expression</b> that returns a value, it can match on <b>types</b> and <b>record structure</b> (finalised in Java 21 by JEP 440 and JEP 441), and the compiler checks that it is <b>exhaustive</b>. Together with records and sealed types (chapter 4) this gives Java algebraic data types: you can model "a response is either text, a tool call or a refusal" and the compiler forces every switch to handle each case.</p>`,
    sections: [
      { t: "Switch expressions",
        body: `<p>The arrow form <code>case X -&gt; ...</code> has <b>no fall-through</b>: exactly one branch runs. Several labels can share a branch (<code>case 4, 5 -&gt;</code>). As an <b>expression</b>, a switch produces a value; a block branch returns its value with <code>yield</code>. A switch expression must be <b>exhaustive</b>: every possible input must be covered, by listing every enum constant, every permitted subtype of a sealed type, or a <code>default</code>.</p>`,
        syntax: R`
int limit = switch (tier) {
    case FREE -> 10;
    case PRO, TEAM -> 100;                 // several labels, one branch
    case ENTERPRISE -> { log("big"); yield 5000; }   // block: yield the value
};`, lang: "java",
        code: { title: "Example", java: R`
public class Main {
    enum Tier { FREE, PRO, ENTERPRISE }

    static int rateLimit(Tier tier) {
        return switch (tier) {          // covers every constant: no default needed
            case FREE -> 10;
            case PRO -> 100;
            case ENTERPRISE -> {
                int base = 1000;
                yield base * 5;         // yield returns a value from a block
            }
        };
    }

    static String category(int status) {
        return switch (status / 100) {
            case 2 -> "success";
            case 3 -> "redirect";
            case 4, 5 -> status == 429 ? "retry later" : "error";
            default -> "unknown";
        };
    }

    public static void main(String[] args) {
        for (Tier t : Tier.values()) System.out.println(t + " -> " + rateLimit(t) + " req/min");
        for (int s : new int[]{200, 301, 429, 503}) System.out.println(s + " " + category(s));
    }
}` },
        output: R`
FREE -> 10 req/min
PRO -> 100 req/min
ENTERPRISE -> 5000 req/min
200 success
301 redirect
429 retry later
503 error`,
        works: `<p>Each arrow branch is self-contained, so no <code>break</code> is needed and nothing falls through. The enum switch lists all three constants, so the compiler accepts it as exhaustive without a <code>default</code>; if someone later adds a constant and recompiles, every such switch becomes a compile error until it handles the new case.</p>`,
        steps: [
          "For <code>switch (status / 100)</code> javac evaluates the int once and emits a <code>tableswitch</code> (a jump table indexed by the value) when the labels are dense, or a <code>lookupswitch</code> (a sorted key search) when they are sparse.",
          "For the enum switch, javac switches on the constant's <code>ordinal()</code> through a small mapping array, so the code keeps working if constants are reordered.",
          "Because the enum switch has no <code>default</code>, javac adds a hidden one that throws <code>MatchException</code> (Java 21) if an unknown constant shows up at run time, which can only happen when the enum was recompiled separately.",
          "A <code>yield</code> in a block branch leaves the value on the operand stack as the result of the whole switch expression, exactly like the value after <code>-&gt;</code>.",
        ],
        breaks: { t: "Fall-through in the old statement switch", lang: "java", code: R`
public class Main {
    public static void main(String[] args) {
        int status = 404;
        String msg = "";
        switch (status) {
            case 404:
                msg += "not found; ";
            case 500:
                msg += "server error; ";
            default:
                msg += "unknown";
        }
        System.out.println(msg);
    }
}`, error: R`
not found; server error; unknown`,
          why: `<p>In the colon form, case labels are just jump targets into one block of code. The jump table sends 404 to its label, and then execution simply continues through the following labels because nothing jumps out. Every missing <code>break</code> is a latent bug, which is why the arrow form was added.</p>`,
          fix: R`
public class Main {
    public static void main(String[] args) {
        int status = 404;
        String msg = switch (status) {
            case 404 -> "not found";
            case 500 -> "server error";
            default -> "unknown";
        };
        System.out.println(msg);
    }
}` } },

      { t: "Pattern matching with instanceof and switch",
        body: `<p>A <b>type pattern</b> tests a type and binds a variable in one step. <code>if (o instanceof String s)</code> replaces the old "test, then cast" idiom, and <code>s</code> is in scope only where the test is known to be true (<b>flow scoping</b>), so <code>o instanceof String s &amp;&amp; s.length() &gt; 3</code> is legal. In Java 21 <code>switch</code> accepts patterns too: <code>case Integer i</code>, guarded patterns with <code>when</code>, and an explicit <code>case null</code>. Cases are tested top to bottom, and the compiler rejects a case that can never match because an earlier one already covers it (<b>dominance</b>).</p>`,
        code: { title: "Example", java: R`
public class Main {
    static String describe(Object payload) {
        return switch (payload) {
            case null -> "missing payload";
            case Integer i when i < 0 -> "negative number " + i;
            case Integer i -> "number " + i;
            case String s when s.isBlank() -> "blank text";
            case String s -> "text of length " + s.length();
            case int[] arr -> "int array of " + arr.length;
            default -> "unsupported " + payload.getClass().getSimpleName();
        };
    }

    public static void main(String[] args) {
        Object o = "hello";
        if (o instanceof String s && s.length() > 3) {     // s exists only where the match succeeded
            System.out.println("instanceof matched: " + s.toUpperCase());
        }
        Object[] inputs = {null, -5, 42, "  ", "tokens", new int[3], 2.5};
        for (Object in : inputs) System.out.println(describe(in));
    }
}` },
        output: R`
instanceof matched: HELLO
missing payload
negative number -5
number 42
blank text
text of length 6
int array of 3
unsupported Double`,
        works: `<p>Each case is tried in order. <code>-5</code> matches <code>Integer i when i &lt; 0</code>; <code>42</code> fails the guard and falls to the next label, the unguarded <code>Integer i</code>. <code>2.5</code> is a <code>Double</code>, which no case names, so it reaches <code>default</code>. Without <code>case null</code>, a pattern switch throws <code>NullPointerException</code> on null, just like the old switch.</p>`,
        steps: [
          "<code>o instanceof String s</code> compiles to <code>instanceof</code>, then a <code>checkcast</code> and a store into a new local <code>s</code>, executed only on the true path.",
          "A pattern <code>switch</code> compiles to an <code>invokedynamic</code> call to <code>SwitchBootstraps.typeSwitch</code>, which returns the index of the first case label whose type matches, starting from a given index.",
          "javac then emits a normal <code>tableswitch</code> on that index. If the selected case has a guard and the guard is false, the code calls the bootstrap again starting from the <i>next</i> index.",
          "<code>case null</code> is checked before the type tests. Boxed values are matched as objects, so <code>Integer i</code> matches the boxed <code>-5</code>.",
        ],
        breaks: { t: "A case label dominated by an earlier one", lang: "java", code: R`
public class Main {
    static String describe(Object o) {
        return switch (o) {
            case CharSequence cs -> "some text";
            case String s -> "a string";
            default -> "other";
        };
    }

    public static void main(String[] args) {
        System.out.println(describe("x"));
    }
}`, error: R`
Main.java:5: error: this case label is dominated by a preceding case label
            case String s -> "a string";`,
          why: `<p>Every <code>String</code> is a <code>CharSequence</code>, so the first case always wins (step 2 returns the first match) and <code>case String s</code> could never run. The compiler treats unreachable cases as errors rather than silently ignoring them.</p>`,
          fix: R`
public class Main {
    static String describe(Object o) {
        return switch (o) {
            case String s -> "a string";          // most specific first
            case CharSequence cs -> "some text";
            default -> "other";
        };
    }

    public static void main(String[] args) {
        System.out.println(describe("x") + ", " + describe(new StringBuilder("y")));
    }
}` } },

      { t: "Record patterns and exhaustive switches",
        body: `<p>A <b>record pattern</b> (Java 21, JEP 440) matches a record and pulls out its components in one step: <code>case Add(Expr l, Expr r)</code>. Patterns nest, so <code>case Neg(Neg(Expr inner))</code> matches a double negation. <code>var</code> can stand for a component type. When the switch is over a <b>sealed</b> type, the compiler knows every possible subtype and checks that the cases cover them all, so no <code>default</code> is needed, and adding a new subtype turns every incomplete switch into a compile error. This is the Java version of algebraic data types and is how parsers, interpreters and message routers are written in modern Java.</p>`,
        code: { title: "Example", java: R`
public class Main {
    sealed interface Expr permits Num, Add, Mul, Neg {}
    record Num(double value) implements Expr {}
    record Add(Expr left, Expr right) implements Expr {}
    record Mul(Expr left, Expr right) implements Expr {}
    record Neg(Expr inner) implements Expr {}

    static double eval(Expr e) {
        return switch (e) {
            case Num n -> n.value();
            case Add(Expr l, Expr r) -> eval(l) + eval(r);
            case Mul(Num(double v), Expr r) when v == 0 -> 0;   // nested pattern: skip the right side
            case Mul(Expr l, Expr r) -> eval(l) * eval(r);
            case Neg(Neg(Expr inner)) -> eval(inner);         // double negation
            case Neg(Expr inner) -> -eval(inner);
        };
    }

    static String show(Expr e) {
        return switch (e) {
            case Num(var v) -> String.valueOf(v);
            case Add(var l, var r) -> "(" + show(l) + " + " + show(r) + ")";
            case Mul(var l, var r) -> show(l) + " * " + show(r);
            case Neg(var inner) -> "-" + show(inner);
        };
    }

    public static void main(String[] args) {
        Expr e = new Add(new Num(2), new Mul(new Num(3), new Neg(new Neg(new Num(4)))));
        System.out.println(show(e) + " = " + eval(e));
        Expr z = new Mul(new Num(0), new Add(new Num(1), new Num(2)));
        System.out.println(show(z) + " = " + eval(z));
    }
}` },
        output: R`
(2.0 + 3.0 * --4.0) = 14.0
0.0 * (1.0 + 2.0) = 0.0`,
        works: `<p><code>Expr</code> is sealed with four permitted records, and each switch has a case that covers each of them (the guarded <code>Mul</code> case does not count toward coverage, but the unguarded <code>Mul(Expr l, Expr r)</code> does). So the compiler accepts both switches without <code>default</code>. Record patterns call the accessors for you, so <code>Add(Expr l, Expr r)</code> means "if it is an <code>Add</code>, bind <code>left()</code> to <code>l</code> and <code>right()</code> to <code>r</code>".</p>`,
        steps: [
          "The <code>permits</code> clause is written into the class file (<code>PermittedSubclasses</code> attribute). The compiler uses it to know the complete set of subtypes.",
          "For exhaustiveness, javac checks that every permitted subtype is covered by an unguarded pattern. A nested pattern like <code>Neg(Neg(Expr inner))</code> covers only part of <code>Neg</code>, so <code>Neg(Expr inner)</code> is still needed.",
          "At run time, matching <code>Add(Expr l, Expr r)</code> tests <code>instanceof Add</code>, then calls <code>left()</code> and <code>right()</code> and matches each result against its sub-pattern (here, any <code>Expr</code>, including null).",
          "Because the switch is exhaustive without <code>default</code>, javac adds a hidden default that throws <code>MatchException</code> if a class compiled later adds a subtype the switch did not see.",
        ],
        breaks: { t: "Switching over a type that is not sealed", lang: "java", code: R`
public class Main {
    interface Expr {}
    record Num(int value) implements Expr {}
    record Add(Expr left, Expr right) implements Expr {}

    static int eval(Expr e) {
        return switch (e) {
            case Num n -> n.value();
            case Add(Expr l, Expr r) -> eval(l) + eval(r);
        };
    }

    public static void main(String[] args) {
        System.out.println(eval(new Add(new Num(1), new Num(2))));
    }
}`, error: R`
Main.java:7: error: the switch expression does not cover all possible input values
        return switch (e) {`,
          why: `<p>A plain interface can be implemented by any class, now or later, anywhere on the class path, so step 1 has no complete list of subtypes. The compiler cannot prove the two cases are enough and rejects the switch expression. Either add <code>default</code> (and lose the compile-time check) or seal the interface.</p>`,
          fix: R`
public class Main {
    sealed interface Expr permits Num, Add {}
    record Num(int value) implements Expr {}
    record Add(Expr left, Expr right) implements Expr {}

    static int eval(Expr e) {
        return switch (e) {
            case Num n -> n.value();
            case Add(Expr l, Expr r) -> eval(l) + eval(r);
        };
    }

    public static void main(String[] args) {
        System.out.println(eval(new Add(new Num(1), new Num(2))));
    }
}` },
        fact: "Pattern matching arrived in small steps over five releases: <code>instanceof</code> patterns were previewed in Java 14 and finalised in 16, records were final in 16, sealed classes in 17, and pattern matching for <code>switch</code> and record patterns were both finalised in Java 21. Unnamed patterns and variables (<code>case Add(Num n, _)</code>) became final in Java 22." },

      { t: "Pass-by-value: what a method can and cannot change",
        body: `<p>Java passes <b>every</b> argument by value. For a primitive, the method gets a copy of the number. For an object, the method gets a copy of the <b>reference</b>. So a method can <b>mutate</b> the object the caller passed (both references point to it), but it cannot make the caller's variable point to a different object: reassigning the parameter changes only the method's local copy. There is no pass-by-reference in Java, and therefore no way to write a working <code>swap(a, b)</code> for two variables.</p>`,
        code: { title: "Example", java: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    static void reassign(List<String> list) {
        list = new ArrayList<>();      // changes only this method's copy of the reference
        list.add("lost");
    }

    static void mutate(List<String> list) {
        list.add("kept");              // follows the reference to the caller's object
    }

    static void bump(int n) {
        n++;                           // increments a copy
    }

    public static void main(String[] args) {
        List<String> docs = new ArrayList<>(List.of("a"));
        reassign(docs);
        System.out.println("after reassign: " + docs);
        mutate(docs);
        System.out.println("after mutate:   " + docs);
        int count = 1;
        bump(count);
        System.out.println("count: " + count);
    }
}` },
        output: R`
after reassign: [a]
after mutate:   [a, kept]
count: 1`,
        works: `<p>The parameter <code>list</code> is a new local variable initialised with a copy of <code>docs</code>'s reference. Assigning a new list to it rebinds the local only; the caller's <code>docs</code> still points to the original. Calling <code>add</code> through the copy reaches the same object the caller sees.</p>`,
        steps: [
          "At the call, the caller pushes the argument value (a reference, or an int) onto its operand stack and executes <code>invokestatic</code>.",
          "The JVM creates a new frame for the callee and copies the pushed values into its local variable slots 0, 1, and so on.",
          "<code>list = new ArrayList&lt;&gt;()</code> is an <code>astore</code> into the callee's slot 0. The caller's slot is in a different frame and is untouched.",
          "<code>list.add(\"kept\")</code> loads the reference from slot 0 and calls a method on the object it points to, which is the shared heap object.",
          "When the callee returns, its frame is discarded, together with any reassignment it made.",
        ],
        breaks: { t: "Trying to swap two variables in a method", lang: "java", code: R`
public class Main {
    static void swap(Integer a, Integer b) {
        Integer tmp = a;
        a = b;
        b = tmp;
    }

    public static void main(String[] args) {
        Integer x = 1, y = 2;
        swap(x, y);
        System.out.println("x=" + x + " y=" + y);
    }
}`, error: R`
x=1 y=2`,
          why: `<p><code>swap</code> exchanges its own two local copies (step 3) and then its frame is discarded (step 5). <code>x</code> and <code>y</code> in <code>main</code> were never reachable from <code>swap</code>. And <code>Integer</code> is immutable, so there is no object to mutate either.</p>`,
          fix: R`
import java.util.Arrays;

public class Main {
    static void swap(int[] arr, int i, int j) {   // mutate a shared object instead
        int tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
    }

    record Pair(int first, int second) {
        Pair swapped() { return new Pair(second, first); }   // or return a new value
    }

    public static void main(String[] args) {
        int[] xy = {1, 2};
        swap(xy, 0, 1);
        System.out.println(Arrays.toString(xy) + " " + new Pair(1, 2).swapped());
    }
}` } },

      { t: "Overloading and varargs",
        body: `<p>Several methods can share a name if their parameter lists differ: this is <b>overloading</b>. The compiler picks one at <b>compile time</b>, using the <b>static</b> types of the arguments, in three phases: (1) exact match or widening (for example <code>int</code> to <code>long</code>), without boxing or varargs; (2) allowing boxing and unboxing; (3) allowing varargs. The first phase that finds any applicable method wins, and within it the most specific method is chosen. <b>Varargs</b> (<code>String... parts</code>) are sugar for an array parameter: the caller's arguments are packed into a new array.</p>`,
        code: { title: "Example", java: R`
public class Main {
    static String f(long x)    { return "long"; }
    static String f(Integer x) { return "Integer"; }
    static String f(int... xs) { return "varargs(" + xs.length + ")"; }

    static String g(Object o) { return "Object"; }
    static String g(String s) { return "String"; }

    static double mean(double first, double... rest) {   // forces at least one argument
        double sum = first;
        for (double r : rest) sum += r;
        return sum / (1 + rest.length);
    }

    public static void main(String[] args) {
        int i = 7;
        System.out.println(f(i));                    // phase 1: widening int to long wins
        System.out.println(f(Integer.valueOf(7)));   // phase 1: exact match
        System.out.println(f());                     // only varargs applies
        System.out.println(f(1, 2, 3));
        Object o = "hi";
        System.out.println(g(o) + " " + g("hi"));    // chosen by the static type
        System.out.println(mean(2) + " " + mean(1, 2, 3, 4));
    }
}` },
        output: R`
long
Integer
varargs(0)
varargs(3)
Object String
2.0 2.5`,
        works: `<p><code>f(i)</code> with an <code>int</code>: phase 1 allows widening, and <code>f(long)</code> applies, so the compiler never reaches phase 2 where boxing to <code>Integer</code> would be allowed. <code>g(o)</code> picks <code>g(Object)</code> even though the object is a <code>String</code>, because overload choice uses the declared type of <code>o</code>. That is the key difference from overriding, which is chosen at run time by the object's actual class.</p>`,
        steps: [
          "javac collects all methods named <code>f</code> that are accessible, then tries phase 1 (subtyping and primitive widening only).",
          "If phase 1 finds applicable methods, it picks the most specific; otherwise phase 2 adds boxing and unboxing; otherwise phase 3 adds varargs.",
          "The chosen method's exact descriptor (for example <code>f(J)Ljava/lang/String;</code>) is written into the bytecode. Nothing is reconsidered at run time.",
          "For a varargs call, javac emits code that allocates an array (<code>new int[]{1, 2, 3}</code>, or an empty array for <code>f()</code>) and passes it as one argument.",
        ],
        breaks: { t: "An ambiguous call with null", lang: "java", code: R`
public class Main {
    static void log(String message) { System.out.println("text " + message); }
    static void log(Integer code)   { System.out.println("code " + code); }

    public static void main(String[] args) {
        log(null);
    }
}`, error: R`
Main.java:6: error: reference to log is ambiguous
        log(null);
  both method log(String) in Main and method log(Integer) in Main match`,
          why: `<p><code>null</code> can be converted to any reference type, so both methods apply in phase 1, and neither parameter type is a subtype of the other, so neither is more specific (step 2). The compiler refuses to guess. In real code this usually appears when a variable that could be null is replaced by a literal in a test.</p>`,
          fix: R`
public class Main {
    static void log(String message) { System.out.println("text " + message); }
    static void log(Integer code)   { System.out.println("code " + code); }

    public static void main(String[] args) {
        log((String) null);      // the cast fixes the static type
        String missing = null;
        log(missing);            // or use a typed variable
    }
}` },
        warn: "Avoid overloads that differ only by boxed versus primitive types or by unrelated reference types. Prefer distinct names (<code>logText</code>, <code>logCode</code>); callers and readers will both thank you." },

      { t: "Recursion and the call stack",
        body: `<p>Each method call pushes a <b>frame</b> on the current thread's stack, holding its parameters, locals and operand stack, plus the return address. Recursion is natural for tree-shaped data (JSON documents, file trees, syntax trees, nested comments). Each thread's stack has a fixed maximum size (set with <code>-Xss</code>; commonly 1 MB on 64-bit Linux by default), so very deep recursion throws <code>StackOverflowError</code>. The JVM does not perform tail-call elimination, so even a tail-recursive method uses one frame per call. For depth that depends on input size, such as a linked list or a long chain, use a loop or an explicit stack.</p>`,
        code: { title: "Example", java: R`
import java.util.List;

public class Main {
    record Node(String name, List<Node> children) {
        Node(String name, Node... children) { this(name, List.of(children)); }
    }

    static int count(Node n) {
        int total = 1;
        for (Node c : n.children()) total += count(c);
        return total;
    }

    static int depth(Node n) {
        int max = 0;
        for (Node c : n.children()) max = Math.max(max, depth(c));
        return 1 + max;
    }

    static long factorial(int n) {
        return n <= 1 ? 1 : n * factorial(n - 1);
    }

    public static void main(String[] args) {
        Node tree = new Node("root",
                new Node("a", new Node("a1"), new Node("a2")),
                new Node("b"));
        System.out.println("nodes=" + count(tree) + " depth=" + depth(tree));
        System.out.println("20! = " + factorial(20));
    }
}` },
        output: R`
nodes=5 depth=3
20! = 2432902008176640000`,
        works: `<p>Each call handles one node and delegates the children to further calls; the base case is a node with no children, where the loop does nothing. The stack never gets deeper than the tree (3 frames of <code>count</code> here). 20! is the largest factorial that fits in a <code>long</code>; 21! would overflow silently.</p>`,
        steps: [
          "<code>count(root)</code> pushes a frame with slot 0 = the root reference and a local <code>total</code>.",
          "The loop calls <code>count(a)</code>, which pushes a second frame on top. That frame calls <code>count(a1)</code>, a third frame, which has no children and returns 1.",
          "Each return pops a frame and pushes the result onto the caller's operand stack, where <code>iadd</code> adds it to <code>total</code>.",
          "The maximum depth reached is the tree height, not the node count. The JIT may inline a few levels of recursion, but the logical depth is the same.",
        ],
        breaks: { t: "Recursion whose depth grows with the input", lang: "java", code: R`
public class Main {
    static long sum(int n) {
        return n == 0 ? 0 : n + sum(n - 1);   // one frame per number
    }

    public static void main(String[] args) {
        System.out.println(sum(10_000_000));
    }
}`, error: R`
Exception in thread "main" java.lang.StackOverflowError`,
          why: `<p>Each call adds a frame (step 1) and none returns until <code>n</code> reaches 0, so ten million frames would be needed at once. The thread's stack runs out long before that, and the JVM throws <code>StackOverflowError</code>. Being in tail position does not help: HotSpot does not reuse the frame.</p>`,
          fix: R`
public class Main {
    static long sum(int n) {
        long total = 0;
        for (int i = 1; i <= n; i++) total += i;   // constant stack depth
        return total;
    }

    public static void main(String[] args) {
        System.out.println(sum(10_000_000));
    }
}` },
        tip: "For trees of unknown depth (user-supplied JSON, deeply nested comments), traverse with an <code>ArrayDeque</code> as an explicit stack. It lives on the heap, which is much larger than a thread stack." },
    ],
    scenario: `<p>An agent service calls an LLM and receives one of several response shapes: plain text, one or more tool calls, a refusal, or an error with a retry hint. The team models them as a sealed interface <code>ModelReply</code> with four records and handles each with a switch using record patterns, for example <code>case ToolCall(var name, var args) when registry.has(name) -&gt; ...</code>. Six months later the provider adds a "reasoning" block. Adding <code>record Reasoning(String text) implements ModelReply</code> to the permits list makes the build fail at the three switches that did not handle it, instead of silently dropping the new block in production. The same codebase replaced a recursive JSON walker with an explicit stack after a customer uploaded a document nested 50,000 levels deep and crashed a worker thread with <code>StackOverflowError</code>.</p>`,
    pitfalls: [
      "Forgetting <code>break</code> in an old-style switch statement, so execution falls through into the next case.",
      "Adding <code>default</code> to a switch over a sealed type or enum, which silences the compiler error you want when a new case is added.",
      "Ordering pattern cases from general to specific; the compiler reports the dominated case, but only after you wonder why.",
      "Expecting a method to change the caller's variable by reassigning a parameter.",
      "Overloading methods on boxed versus primitive or unrelated reference types, then calling them with <code>null</code> or literals.",
      "Recursing over input-sized structures (lists, chains, user-supplied nesting) and hitting <code>StackOverflowError</code>.",
    ],
    why: [
      ["Why is a switch over a sealed interface better than a chain of instanceof checks?", "The compiler knows the complete set of subtypes and checks that every one is handled. Adding a subtype later becomes a compile error at each incomplete switch, instead of a missed case in production."],
      ["Why is overload resolution done at compile time but overriding at run time?", "Overloads are different methods that happen to share a name, so the compiler picks one using the declared argument types and writes its exact signature into the bytecode. Overriding replaces the same method in a subclass, so the JVM must look at the receiver's actual class at run time (virtual dispatch)."],
      ["Why can't Java eliminate tail calls?", "The JVM specification and many tools rely on a faithful call stack (stack traces, security checks that walk the stack, debuggers), and HotSpot does not implement frame reuse. So recursion depth is limited by the thread stack size."],
    ],
    recall: [
      ["How does a block branch of a switch expression return its value?", "With yield."],
      ["What does a pattern switch do with null if there is no case null?", "It throws NullPointerException."],
      ["What makes a switch over a sealed type exhaustive?", "An unguarded case covering each permitted subtype; guarded cases do not count."],
      ["Does Java pass objects by reference?", "No. It passes a copy of the reference, by value. The method can mutate the object but cannot rebind the caller's variable."],
      ["What are the three phases of overload resolution?", "1: widening and subtyping only; 2: plus boxing and unboxing; 3: plus varargs. The first phase with an applicable method wins."],
      ["What error does too-deep recursion cause?", "StackOverflowError (an Error, not an Exception)."],
    ],
    quiz: [
      { q: "What does this print?", lang: "java", code: R`
int x = 2;
switch (x) {
    case 1: System.out.print("one ");
    case 2: System.out.print("two ");
    case 3: System.out.print("three ");
    default: System.out.print("other");
}
System.out.println();`, choices: ["two", "two three other", "two other", "one two three other"], answer: 1, explain: "The colon form falls through: execution jumps to case 2 and then runs every following statement because there is no break." },
      { q: "What does this print?", lang: "java", code: R`
public class Main {
    static void change(StringBuilder sb) {
        sb.append("b");
        sb = new StringBuilder("z");
        sb.append("c");
    }
    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder("a");
        change(sb);
        System.out.println(sb);
    }
}`, choices: ["a", "ab", "zc", "abc"], answer: 1, explain: "The first append mutates the caller's object through the copied reference. Reassigning sb inside change only rebinds the local copy, so the second append goes to a different object." },
      { q: "What does this print?", lang: "java", code: R`
public class Main {
    static String f(long x) { return "long"; }
    static String f(Integer x) { return "Integer"; }
    static String f(Object x) { return "Object"; }
    public static void main(String[] args) {
        short s = 1;
        System.out.println(f(s));
    }
}`, choices: ["long", "Integer", "Object", "It does not compile"], answer: 0, explain: "Phase 1 allows primitive widening from short to long, so f(long) applies and the compiler stops there. Boxing (which would give Short, matching Object, never Integer) is only considered in phase 2." },
      { q: "You add a new record to the permits list of a sealed interface. Where do you find out which code must handle it?", choices: ["Only at run time, through MatchException", "At compile time, at every switch over the interface that has no default", "Nowhere; switches ignore unknown subtypes", "In the unit tests only"], answer: 1, explain: "Switches over a sealed type without default must cover every permitted subtype, so each one fails to compile until it handles the new record. MatchException only happens if the switch's class was not recompiled." },
    ],
  },

  /* ------------------------------------------------------------------ 4 */
  {
    id: "oop", title: "Object-oriented Java: classes, interfaces, records, enums and sealed types",
    lead: "How Java objects are built and dispatched, and the modern toolkit for modelling a domain: encapsulated classes, interfaces with default methods, the equals/hashCode contract, records, enums and sealed hierarchies.",
    body: `<p>Everything in Java (except primitives) is an object, and every object is an instance of a class. A class bundles <b>state</b> (fields) and <b>behaviour</b> (methods) and controls access with <code>private</code>, package-private (no modifier), <code>protected</code> and <code>public</code>. Single inheritance of classes (<code>extends</code>) is combined with multiple inheritance of interfaces (<code>implements</code>).</p>
<p>Modern Java adds three building blocks that change how domains are modelled. <b>Records</b> (Java 16) are concise immutable data carriers. <b>Enums</b> are classes with a fixed set of instances. <b>Sealed</b> classes and interfaces (Java 17) restrict which classes may extend them, so the compiler knows every subtype. A common modern design is: records for data, sealed interfaces for "one of these shapes", enums for fixed sets, ordinary classes for things with behaviour and mutable state, and interfaces for capabilities.</p>`,
    sections: [
      { t: "Classes, constructors and encapsulation",
        body: `<p>A <b>constructor</b> initialises a new object. It can validate its arguments and refuse to create an invalid object, and it can delegate to another constructor with <code>this(...)</code>. <b>Encapsulation</b> means fields are <code>private</code> and the class exposes only operations that keep its invariants true: here, "used never exceeds limit". Fields that never change should be <code>final</code>: the compiler then checks that every constructor assigns them exactly once, and the Java Memory Model guarantees other threads see their values once the constructor finishes.</p>`,
        code: { title: "Example", java: R`
public class Main {
    static final class TokenBudget {
        private final String team;
        private final int limit;
        private int used;                 // starts at 0: fields get default values

        TokenBudget(String team, int limit) {
            if (limit <= 0) throw new IllegalArgumentException("limit must be positive: " + limit);
            this.team = team;
            this.limit = limit;
        }

        TokenBudget(String team) {
            this(team, 10_000);           // delegate to the main constructor
        }

        boolean tryConsume(int tokens) {
            if (used + tokens > limit) return false;   // the invariant is enforced in one place
            used += tokens;
            return true;
        }

        int remaining() { return limit - used; }
        String team() { return team; }
    }

    public static void main(String[] args) {
        TokenBudget b = new TokenBudget("search", 1_000);
        System.out.println(b.tryConsume(700) + " " + b.tryConsume(400) + " remaining=" + b.remaining());
        System.out.println(new TokenBudget("ads").remaining());
        try {
            new TokenBudget("bad", 0);
        } catch (IllegalArgumentException e) {
            System.out.println("rejected: " + e.getMessage());
        }
    }
}` },
        output: R`
true false remaining=300
10000
rejected: limit must be positive: 0`,
        works: `<p>No code outside the class can touch <code>used</code>, so the only way to change it is <code>tryConsume</code>, which checks the limit first. The second call is refused because 700 + 400 exceeds 1,000. The constructor rejects a non-positive limit, so an invalid budget can never exist.</p>`,
        steps: [
          "<code>new TokenBudget(...)</code> compiles to two instructions: <code>new</code>, which allocates the object on the heap with every field zeroed (<code>used = 0</code>, references null), and <code>invokespecial &lt;init&gt;</code>, which runs the constructor.",
          "Every constructor first calls a superclass constructor (implicitly <code>super()</code>, here <code>Object()</code>) or another constructor of the same class with <code>this(...)</code>.",
          "Then field initialisers run, then the constructor body. The body may throw, in which case the half-built object is never returned to the caller and simply becomes garbage.",
          "javac checks that each <code>final</code> field is <b>definitely assigned</b> exactly once on every path through the constructor.",
          "<code>private</code> is checked by the compiler and again by the JVM when it links the bytecode, so another class cannot access the field even with hand-written bytecode (reflection needs explicit permission).",
        ],
        breaks: { t: "A parameter that shadows the field", lang: "java", code: R`
public class Main {
    static class Model {
        private String name;

        Model(String name) {
            name = name;          // assigns the parameter to itself
        }

        String name() { return name; }
    }

    public static void main(String[] args) {
        System.out.println(new Model("gpt-small").name());
    }
}`, error: R`
null`,
          why: `<p>Inside the constructor, the simple name <code>name</code> refers to the nearest declaration, the parameter. So the statement copies the parameter to itself and the field keeps its default value from step 1, <code>null</code>. It compiles without error because the field is not <code>final</code>. Had it been <code>final</code>, step 4 would have reported <code>variable name might not have been initialized</code>, which is a good reason to make fields final by default.</p>`,
          fix: R`
public class Main {
    static class Model {
        private final String name;     // final turns this bug into a compile error

        Model(String name) {
            this.name = name;          // this.name is the field
        }

        String name() { return name; }
    }

    public static void main(String[] args) {
        System.out.println(new Model("gpt-small").name());
    }
}` } },

      { t: "Inheritance, polymorphism and dynamic dispatch",
        body: `<p>A subclass <code>extends</code> one superclass, inherits its accessible members and can <b>override</b> its instance methods. A variable of the superclass type can refer to any subclass object, and calling an overridden method runs the version of the object's <b>actual</b> class: this is <b>dynamic dispatch</b>, the core of polymorphism. An <code>abstract</code> class can declare methods without bodies that subclasses must implement, and a <code>final</code> method cannot be overridden. The pattern below, where a final method calls an abstract one, is the <b>template method</b> pattern used throughout frameworks such as Spring.</p>`,
        code: { title: "Example", java: R`
import java.util.List;

public class Main {
    static abstract class Classifier {
        private final String name;
        Classifier(String name) { this.name = name; }

        abstract double score(String text);            // each subclass decides how

        final String classify(String text) {           // template method: fixed structure
            double s = score(text);
            return name + ": " + (s >= 0.5 ? "spam" : "ham") + String.format(" (%.2f)", s);
        }
    }

    static class KeywordClassifier extends Classifier {
        KeywordClassifier() { super("keyword"); }
        @Override double score(String text) { return text.contains("FREE") ? 0.9 : 0.1; }
    }

    static class LengthClassifier extends Classifier {
        LengthClassifier() { super("length"); }
        @Override double score(String text) { return Math.min(1.0, text.length() / 40.0); }
    }

    public static void main(String[] args) {
        List<Classifier> models = List.of(new KeywordClassifier(), new LengthClassifier());
        for (Classifier m : models) {
            System.out.println(m.classify("Claim your FREE tokens"));   // one call site, two behaviours
        }
    }
}` },
        output: R`
keyword: spam (0.90)
length: spam (0.55)`,
        works: `<p>Inside <code>classify</code>, the call <code>score(text)</code> is written once, but it runs <code>KeywordClassifier.score</code> for the first object and <code>LengthClassifier.score</code> for the second, because the JVM picks the method from the receiver's class each time. <code>@Override</code> asks the compiler to confirm that the method really overrides something, catching typos in names or parameter types.</p>`,
        steps: [
          "javac compiles <code>score(text)</code> to <code>invokevirtual Classifier.score(String)</code>: it records only the declared class and signature.",
          "Each loaded class has a method table (vtable) in which an overriding method occupies the same slot as the method it overrides.",
          "At run time, <code>invokevirtual</code> reads the receiver's actual class from the object header and calls whatever is in that slot.",
          "The JIT watches call sites. If only one or two receiver classes ever appear, it inlines them behind a cheap type check (an inline cache), so virtual calls usually cost nothing in hot code.",
          "Fields are not dispatched dynamically: a field access is resolved from the declared type at compile time. Only instance methods are polymorphic.",
        ],
        breaks: { t: "Calling an overridable method from a constructor", lang: "java", code: R`
public class Main {
    static class Base {
        Base() {
            System.out.println("Base constructor sees: " + describe());
        }
        String describe() { return "base"; }
    }

    static class Child extends Base {
        private String model = "gpt-small";
        @Override String describe() { return "child using " + model.toUpperCase(); }
    }

    public static void main(String[] args) {
        new Child();
    }
}`, error: R`
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "String.toUpperCase()" because "this.model" is null`,
          why: `<p>Construction order is: allocate with zeroed fields, run <code>Base()</code>, then run <code>Child</code>'s field initialisers. <code>Base()</code> calls <code>describe()</code>, and dynamic dispatch (step 3) picks <code>Child.describe</code> because the object is already a <code>Child</code>. But <code>model</code> has not been initialised yet, so it is still null. The object is observed half-built.</p>`,
          fix: R`
public class Main {
    static class Base {
        private final String description;
        Base(String description) {            // the subclass passes what the base needs
            this.description = description;
            System.out.println("Base constructor sees: " + description);
        }
    }

    static class Child extends Base {
        Child(String model) {
            super("child using " + model.toUpperCase());
        }
    }

    public static void main(String[] args) {
        new Child("gpt-small");
    }
}` },
        tip: "Prefer composition over inheritance for reuse: hold a collaborator in a field and delegate to it. Use inheritance when the subclass really is a specialised version of the base and the base was designed to be extended." },

      { t: "Interfaces: abstract, default, static and private methods",
        body: `<p>An <b>interface</b> declares a capability as a set of method signatures. A class can implement many interfaces. Since Java 8 an interface can also contain <b>default</b> methods (with a body, inherited by implementers unless they override), <b>static</b> methods (helpers and factories called on the interface itself), and since Java 9 <b>private</b> methods (shared helpers for the defaults). An interface cannot hold instance state: its fields are implicitly <code>public static final</code> constants. Use an abstract class when subclasses must share state or constructors; use an interface for a capability many unrelated classes can have.</p>`,
        code: { title: "Example", java: R`
import java.util.Arrays;
import java.util.List;

public class Main {
    interface Embedder {
        float[] embed(String text);                                // abstract: implementers decide

        default List<float[]> embedAll(List<String> texts) {       // default: shared behaviour
            return texts.stream().map(this::embed).toList();
        }

        static Embedder hashing(int dims) {                        // static factory
            return text -> vectorFor(text, dims);                  // one abstract method: a lambda works
        }

        private static float[] vectorFor(String text, int dims) {  // private helper
            float[] v = new float[dims];
            for (String w : text.toLowerCase().split(" ")) v[Math.floorMod(w.hashCode(), dims)] += 1;
            return v;
        }
    }

    public static void main(String[] args) {
        Embedder e = Embedder.hashing(4);
        for (float[] v : e.embedAll(List.of("a b", "b b b"))) System.out.println(Arrays.toString(v));
    }
}` },
        output: R`
[0.0, 1.0, 1.0, 0.0]
[0.0, 0.0, 3.0, 0.0]`,
        works: `<p><code>Embedder</code> has exactly one abstract method, so it is a functional interface and a lambda can implement it. The lambda object inherits <code>embedAll</code> for free. <code>String.hashCode</code> is specified exactly ("a" is 97, "b" is 98), so each word always lands in the same bucket: 97 mod 4 is 1, 98 mod 4 is 2.</p>`,
        steps: [
          "A default method is compiled into the interface's class file with a body. A class that does not override it gets it through method resolution, not by copying code.",
          "Calls through an interface type compile to <code>invokeinterface</code>. The JVM finds the implementation in the receiver class, then in its superclasses, then among default methods of its interfaces.",
          "Resolution rules: a method from a class always beats a default from an interface, and a default from a more specific interface beats one from a superinterface.",
          "Static interface methods are called as <code>Embedder.hashing(...)</code> through <code>invokestatic</code>; they are not inherited by implementing classes.",
        ],
        breaks: { t: "Two interfaces with the same default method", lang: "java", code: R`
public class Main {
    interface Local  { default String name() { return "local"; } }
    interface Remote { default String name() { return "remote"; } }

    static class Hybrid implements Local, Remote {}

    public static void main(String[] args) {
        System.out.println(new Hybrid().name());
    }
}`, error: R`
Main.java:5: error: types Local and Remote are incompatible;
  class Hybrid inherits unrelated defaults for name() from types Local and Remote`,
          why: `<p>Neither rule from step 3 applies: <code>Hybrid</code> declares no <code>name()</code> itself and neither interface extends the other. The compiler will not pick one arbitrarily, because the meaning of <code>name()</code> would depend on the order of the <code>implements</code> list.</p>`,
          fix: R`
public class Main {
    interface Local  { default String name() { return "local"; } }
    interface Remote { default String name() { return "remote"; } }

    static class Hybrid implements Local, Remote {
        @Override public String name() {
            return Local.super.name() + "+" + Remote.super.name();   // choose explicitly
        }
    }

    public static void main(String[] args) {
        System.out.println(new Hybrid().name());
    }
}` } },

      { t: "The equals and hashCode contract",
        body: `<p><code>Object.equals</code> compares identity. Value-like classes override it to compare state, and then they <b>must</b> also override <code>hashCode</code>. The contract: <code>equals</code> is reflexive, symmetric, transitive and consistent, and <code>x.equals(null)</code> is false; and <b>equal objects must have equal hash codes</b>. Unequal objects may share a hash code (a collision), which only costs performance. Hash-based collections (<code>HashMap</code>, <code>HashSet</code>, caches, deduplication) rely on this contract: they use the hash to find a bucket and <code>equals</code> only inside it.</p>`,
        code: { title: "Example", java: R`
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class Main {
    static final class ChunkKey {
        private final String docId;
        private final int index;

        ChunkKey(String docId, int index) { this.docId = docId; this.index = index; }

        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof ChunkKey other)) return false;     // also handles null
            return index == other.index && docId.equals(other.docId);
        }

        @Override public int hashCode() { return Objects.hash(docId, index); }   // same fields as equals
    }

    record ChunkId(String docId, int index) {}    // a record generates equals, hashCode and toString

    public static void main(String[] args) {
        Set<ChunkKey> seen = new HashSet<>();
        seen.add(new ChunkKey("doc-1", 0));
        seen.add(new ChunkKey("doc-1", 0));       // equal to an existing element: not added
        seen.add(new ChunkKey("doc-1", 1));
        System.out.println(seen.size() + " " + seen.contains(new ChunkKey("doc-1", 1)));
        System.out.println(new ChunkId("doc-2", 3).equals(new ChunkId("doc-2", 3)) + " " + new ChunkId("doc-2", 3));
    }
}` },
        output: R`
2 true
true ChunkId[docId=doc-2, index=3]`,
        works: `<p>Two keys with the same document and index produce the same hash (both are computed from the same fields) and compare equal, so the set treats them as one element. A record gives you exactly this behaviour automatically, based on all its components.</p>`,
        steps: [
          "<code>seen.add(key)</code> calls <code>key.hashCode()</code>. <code>Objects.hash(docId, index)</code> computes <code>31 * (31 * 1 + docId.hashCode()) + index</code>.",
          "<code>HashMap</code> (which backs <code>HashSet</code>) spreads the hash and masks it with the table size to choose a bucket.",
          "It walks that bucket comparing the stored hash first (a cheap int comparison) and calls <code>equals</code> only when the hashes match.",
          "If an equal key is found, <code>add</code> returns false and the set is unchanged; otherwise a new node is appended to the bucket.",
        ],
        breaks: { t: "Overriding equals but not hashCode", lang: "java", code: R`
import java.util.HashSet;
import java.util.Set;

public class Main {
    static final class ChunkKey {
        final String docId;
        final int index;
        ChunkKey(String docId, int index) { this.docId = docId; this.index = index; }

        @Override public boolean equals(Object o) {
            return o instanceof ChunkKey k && k.index == index && k.docId.equals(docId);
        }
        // hashCode not overridden: Object.hashCode is based on identity
    }

    public static void main(String[] args) {
        Set<ChunkKey> seen = new HashSet<>();
        seen.add(new ChunkKey("doc-1", 0));
        System.out.println(new ChunkKey("doc-1", 0).equals(new ChunkKey("doc-1", 0)));
        System.out.println(seen.contains(new ChunkKey("doc-1", 0)));
    }
}`, error: R`
true
false`,
          why: `<p>The two objects are equal, but each gets an identity-based hash from <code>Object.hashCode</code>, so in step 1 they almost certainly produce different hashes. Step 2 looks in the wrong bucket, or step 3 rejects the entry because the stored hash differs, and <code>equals</code> is never even called. The set silently stores duplicates, and caches miss forever.</p>`,
          fix: R`
import java.util.HashSet;
import java.util.Set;

public class Main {
    record ChunkKey(String docId, int index) {}    // equals and hashCode stay in sync automatically

    public static void main(String[] args) {
        Set<ChunkKey> seen = new HashSet<>();
        seen.add(new ChunkKey("doc-1", 0));
        System.out.println(seen.contains(new ChunkKey("doc-1", 0)));
    }
}` },
        warn: "Never use mutable fields in <code>equals</code> and <code>hashCode</code> for objects stored in a hash set or used as map keys. If a field changes after insertion, the object sits in the bucket for its old hash and can no longer be found." },

      { t: "Records: immutable data carriers",
        body: `<p>A <b>record</b> declares its state in its header: <code>record ChatMessage(String role, String content)</code>. The compiler generates a private final field and a public accessor for each component (<code>role()</code>, not <code>getRole()</code>), a canonical constructor, and <code>equals</code>, <code>hashCode</code> and <code>toString</code> based on all components. A record is implicitly <code>final</code>, extends <code>java.lang.Record</code>, and cannot declare extra instance fields. It can have methods, static members, extra constructors and implement interfaces. A <b>compact constructor</b> (no parameter list) runs before the fields are assigned, so it can validate and normalise the arguments.</p>`,
        code: { title: "Example", java: R`
import java.util.List;

public class Main {
    record ChatMessage(String role, String content, List<String> attachments) {
        ChatMessage {                                         // compact canonical constructor
            if (!List.of("system", "user", "assistant").contains(role))
                throw new IllegalArgumentException("bad role: " + role);
            content = content.strip();                        // normalise the parameter
            attachments = List.copyOf(attachments);           // defensive, unmodifiable copy
        }

        ChatMessage(String role, String content) {            // extra constructor must delegate
            this(role, content, List.of());
        }

        int approxTokens() { return (content.length() + 3) / 4; }
        ChatMessage withContent(String c) { return new ChatMessage(role, c, attachments); }
    }

    public static void main(String[] args) {
        var m = new ChatMessage("user", "  What is a record?  ");
        System.out.println(m);
        System.out.println(m.content() + " ~" + m.approxTokens() + " tokens");
        System.out.println(m.equals(new ChatMessage("user", "What is a record?")));
        System.out.println(m.withContent("Explain sealed types").content());
        try {
            new ChatMessage("robot", "hi");
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}` },
        output: R`
ChatMessage[role=user, content=What is a record?, attachments=[]]
What is a record? ~5 tokens
true
Explain sealed types
bad role: robot`,
        works: `<p>The compact constructor sees the parameters as ordinary variables; it can reassign them, and at the end the compiler assigns each one to its field. Because content is stripped before assignment, two messages that differ only in surrounding spaces become equal. Records are immutable, so "changing" one means creating a new record, as <code>withContent</code> does.</p>`,
        steps: [
          "javac generates <code>private final</code> fields <code>role</code>, <code>content</code>, <code>attachments</code> and public accessor methods with the same names.",
          "The compact constructor body becomes the start of the canonical constructor; javac appends <code>this.role = role; this.content = content; this.attachments = attachments;</code> at the end.",
          "<code>equals</code>, <code>hashCode</code> and <code>toString</code> are generated through <code>invokedynamic</code> calls to <code>ObjectMethods.bootstrap</code>, which builds them from the component list at run time.",
          "Any other constructor must start with <code>this(...)</code>, so every record passes through the canonical constructor and its validation.",
        ],
        breaks: { t: "Records are only shallowly immutable", lang: "java", code: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    record Batch(String id, List<String> prompts) {}

    public static void main(String[] args) {
        List<String> prompts = new ArrayList<>(List.of("hello"));
        Batch b = new Batch("b1", prompts);
        prompts.add("injected later");     // the caller still holds the same list
        System.out.println(b.prompts());
        b.prompts().clear();               // and so does anyone who calls the accessor
        System.out.println(b);
    }
}`, error: R`
[hello, injected later]
Batch[id=b1, prompts=[]]`,
          why: `<p>The generated field is <code>final</code>, which means the <i>reference</i> cannot change (step 1). The list it points to is a mutable <code>ArrayList</code> shared with the caller, so anyone holding that list can change the record's apparent state, and its hash code changes too.</p>`,
          fix: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    record Batch(String id, List<String> prompts) {
        Batch {
            prompts = List.copyOf(prompts);    // copy into an unmodifiable list
        }
    }

    public static void main(String[] args) {
        List<String> prompts = new ArrayList<>(List.of("hello"));
        Batch b = new Batch("b1", prompts);
        prompts.add("injected later");
        System.out.println(b.prompts());
        try {
            b.prompts().clear();
        } catch (UnsupportedOperationException e) {
            System.out.println("cannot modify: " + b);
        }
    }
}` } },

      { t: "Enums and sealed hierarchies",
        body: `<p>An <b>enum</b> is a class with a fixed set of instances, created once when the enum is initialised. Constants can carry fields, have a constructor, and even supply their own method bodies. Enums work with <code>switch</code>, are safe to compare with <code>==</code>, and have fast specialised collections: <code>EnumMap</code> (an array indexed by ordinal) and <code>EnumSet</code> (a bit set).</p>
<p>A <b>sealed</b> class or interface lists the classes allowed to extend it: <code>sealed interface Result permits Ok, Failed</code>. Each permitted subclass must be <code>final</code>, <code>sealed</code> or <code>non-sealed</code> (records are implicitly final). Use an enum when the alternatives are fixed values, and a sealed interface with records when each alternative carries different data.</p>`,
        code: { title: "Example", java: R`
import java.util.EnumMap;
import java.util.Map;

public class Main {
    enum Provider {
        LOCAL(0.0) {
            @Override String authHeader(String key) { return "none"; }
        },
        CLOUD(2.50) {
            @Override String authHeader(String key) { return "Authorization: Bearer " + key; }
        };

        private final double dollarsPerMillionTokens;
        Provider(double price) { this.dollarsPerMillionTokens = price; }
        abstract String authHeader(String key);       // each constant supplies its own body
        double cost(long tokens) { return tokens * dollarsPerMillionTokens / 1_000_000; }
    }

    sealed interface Result permits Ok, Failed {}
    record Ok(String text) implements Result {}
    record Failed(int status, boolean retryable) implements Result {}

    static String handle(Result r) {
        return switch (r) {
            case Ok(var text) -> "ok: " + text;
            case Failed(var status, var retry) when retry -> "retry after " + status;
            case Failed f -> "give up: " + f.status();
        };
    }

    public static void main(String[] args) {
        Map<Provider, Long> usage = new EnumMap<>(Provider.class);
        usage.put(Provider.CLOUD, 400_000L);
        usage.put(Provider.LOCAL, 1_000_000L);
        usage.forEach((p, t) -> System.out.printf("%s %s $%.2f%n", p, p.authHeader("k"), p.cost(t)));
        System.out.println(Provider.valueOf("CLOUD").ordinal() + " " + Provider.values().length);
        for (Result r : new Result[]{new Ok("hi"), new Failed(429, true), new Failed(400, false)}) {
            System.out.println(handle(r));
        }
    }
}` },
        output: R`
LOCAL none $0.00
CLOUD Authorization: Bearer k $1.00
1 2
ok: hi
retry after 429
give up: 400`,
        works: `<p><code>EnumMap</code> iterates in declaration order, so <code>LOCAL</code> prints first even though <code>CLOUD</code> was inserted first. Each constant's <code>authHeader</code> body is its own override. The switch over <code>Result</code> needs no <code>default</code>: <code>Ok</code> is covered, and the unguarded <code>Failed f</code> covers every <code>Failed</code> the guarded case did not take.</p>`,
        steps: [
          "javac compiles the enum to a class extending <code>java.lang.Enum</code>. Each constant is a <code>public static final</code> field created in the static initialiser, in declaration order, with an ordinal (0, 1, ...).",
          "A constant with a body becomes an anonymous subclass of the enum, so <code>authHeader</code> is dispatched virtually like any override.",
          "<code>EnumMap</code> stores values in an array indexed by <code>ordinal()</code>, so <code>put</code> and <code>get</code> are an array access with no hashing.",
          "For the sealed interface, javac writes the permitted subclasses into the class file. The compiler and the JVM both reject any other class that tries to implement it.",
        ],
        breaks: { t: "Extending a sealed type without permission", lang: "java", code: R`
public class Main {
    sealed interface Result permits Ok {}
    record Ok(String text) implements Result {}
    record Timeout(long millis) implements Result {}

    public static void main(String[] args) {
        System.out.println(new Ok("hi"));
    }
}`, error: R`
Main.java:4: error: class is not allowed to extend sealed class: Result (as it is not listed in its 'permits' clause)`,
          why: `<p><code>Timeout</code> is not in the <code>permits</code> list (step 4), so it may not implement <code>Result</code>. This is the point of sealing: the set of subtypes is closed, which is what lets switches be checked for exhaustiveness. Adding a subtype is a deliberate change to the sealed type itself.</p>`,
          fix: R`
public class Main {
    sealed interface Result permits Ok, Timeout {}
    record Ok(String text) implements Result {}
    record Timeout(long millis) implements Result {}

    public static void main(String[] args) {
        Result r = new Timeout(30_000);
        System.out.println(switch (r) {
            case Ok ok -> ok.text();
            case Timeout(var ms) -> "timed out after " + ms + " ms";
        });
    }
}` },
        fact: "In <i>Effective Java</i>, Joshua Bloch recommends a single-element enum as the best way to implement a singleton: the JVM creates the instance exactly once during class initialisation, and serialisation and reflection cannot create a second one, because the JVM refuses to construct enum instances reflectively." },
    ],
    scenario: `<p>A retrieval service stores document chunks keyed by <code>(docId, chunkIndex)</code>. The first version used a hand-written key class that overrode <code>equals</code> but not <code>hashCode</code>; the embedding cache missed on every lookup and the service re-embedded the same chunks, multiplying the bill from the embedding provider. Replacing the key with a <code>record</code> fixed it in one line. The same team modelled provider responses as a sealed interface of records and provider configuration as an enum with per-constant behaviour, so adding a provider meant adding one enum constant, and adding a response shape meant the compiler listed every place that had to handle it.</p>`,
    pitfalls: [
      "Overriding <code>equals</code> without <code>hashCode</code>, so hash-based collections and caches silently fail.",
      "Assigning a constructor parameter to itself (<code>name = name</code>) instead of the field (<code>this.name = name</code>).",
      "Calling overridable methods from a constructor, which lets subclasses see their own fields uninitialised.",
      "Assuming a record is deeply immutable when one of its components is a mutable list or array.",
      "Adding <code>default</code> to switches over enums or sealed types, which hides missing cases when a new constant or subtype is added.",
      "Building deep inheritance trees for code reuse where composition (a field plus delegation) would be simpler and less fragile.",
    ],
    why: [
      ["Why must equal objects have equal hash codes?", "Hash-based collections use the hash to decide which bucket to look in, and compare with equals only inside that bucket. If two equal objects had different hashes, a lookup would search the wrong bucket and never find the stored one."],
      ["Why are records final and unable to declare extra instance fields?", "A record is defined to be exactly its components: its constructor, accessors, equals, hashCode and toString are all derived from them. Extra state or subclasses would break that guarantee, for example by making two records with equal components behave differently."],
      ["Why use a sealed interface instead of an enum?", "Enum constants are single fixed instances with the same fields. A sealed interface lets each alternative be its own type with its own data (a tool call has a name and arguments, a refusal has a reason), while still giving the compiler a closed set to check switches against."],
    ],
    recall: [
      ["What does new compile to?", "A new instruction that allocates a zeroed object, then invokespecial of the constructor."],
      ["What runs first in a constructor?", "A call to the superclass constructor (or this(...)), then field initialisers, then the body."],
      ["When do two default methods conflict?", "When a class inherits the same default from two interfaces that are unrelated and does not override it; fix with an override that calls X.super.m()."],
      ["What does a record generate?", "Private final fields, accessors, a canonical constructor, and equals, hashCode and toString from all components."],
      ["What modifiers must a permitted subclass of a sealed class have?", "final, sealed or non-sealed (records and enums are implicitly final)."],
      ["Why is EnumMap fast?", "It stores values in an array indexed by the constant's ordinal, with no hashing."],
    ],
    quiz: [
      { q: "What does this print?", lang: "java", code: R`
public class Main {
    static class A { String who() { return "A"; } String hello() { return "hello from " + who(); } }
    static class B extends A { @Override String who() { return "B"; } }
    public static void main(String[] args) {
        A a = new B();
        System.out.println(a.hello());
    }
}`, choices: ["hello from A", "hello from B", "It does not compile", "hello from null"], answer: 1, explain: "hello is inherited from A, but the call who() inside it is dispatched on the actual object, which is a B." },
      { q: "A class overrides equals but not hashCode. What is the most likely symptom?", choices: ["A compile error", "ClassCastException when used in a HashSet", "HashSet.contains returns false for an equal object, and duplicates get stored", "equals stops working"], answer: 2, explain: "Equal objects get different identity-based hash codes, so the set looks in the wrong bucket. Nothing fails loudly, which is what makes the bug dangerous." },
      { q: "What does this print?", lang: "java", code: R`
public class Main {
    record Point(int x, int y) {
        Point { if (x < 0) x = 0; }
    }
    public static void main(String[] args) {
        System.out.println(new Point(-5, 3));
    }
}`, choices: ["Point[x=-5, y=3]", "Point[x=0, y=3]", "It does not compile because x is final", "IllegalArgumentException"], answer: 1, explain: "In a compact constructor the parameters are ordinary variables that may be reassigned; the fields are assigned from them afterwards, so x becomes 0." },
      { q: "Which statement about sealed interfaces is true?", choices: ["Any class in the same package may implement them", "They cannot have records as subtypes", "Only the listed permitted classes may implement them, which lets switches be checked for exhaustiveness", "They must be declared inside an enum"], answer: 2, explain: "The permits clause closes the set of subtypes. Records are a common choice for the permitted classes." },
    ],
  },

  /* ------------------------------------------------------------------ 5 */
  {
    id: "generics", title: "Generics: type parameters, erasure, bounds and wildcards",
    lead: "Write reusable code the compiler can still check: generic classes and methods, what erasure removes at run time, bounded types, why List&lt;Object&gt; is not a supertype of List&lt;String&gt;, wildcards and PECS, and heap pollution.",
    body: `<p><b>Generics</b> (Java 5) let a class or method take <b>type parameters</b>: <code>List&lt;String&gt;</code> is a list the compiler knows contains only strings, so <code>get</code> needs no cast and <code>add(42)</code> is a compile error. The checks happen at compile time. At run time the type arguments are mostly gone: Java implements generics by <b>erasure</b>, which kept compatibility with pre-generics code and libraries but explains every odd restriction of Java generics (no <code>new T()</code>, no <code>List&lt;int&gt;</code>, no <code>instanceof List&lt;String&gt;</code>).</p>
<p>Naming conventions: <code>T</code> for a type, <code>E</code> for an element, <code>K</code> and <code>V</code> for keys and values, <code>R</code> for a result.</p>`,
    sections: [
      { t: "Generic classes, generic methods and inference",
        body: `<p>A <b>generic class</b> declares type parameters after its name (<code>class Cache&lt;K, V&gt;</code>), and every use supplies type arguments (<code>Cache&lt;String, float[]&gt;</code>). A <b>generic method</b> declares its own type parameters before the return type (<code>static &lt;T&gt; T firstOr(List&lt;T&gt; xs, T fallback)</code>), and the compiler <b>infers</b> them from the arguments and the target type. The diamond <code>new HashMap&lt;&gt;()</code> asks the compiler to infer the constructor's type arguments too.</p>`,
        syntax: R`
class Box<T> { private T value; T get() { return value; } }
static <T> T firstOr(List<T> xs, T fallback) { ... }
Box<String> b = new Box<>();                  // diamond: inferred <String>
String s = Main.<String>firstOr(names, "?");  // explicit type argument (rarely needed)`, lang: "java",
        code: { title: "Example", java: R`
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;

public class Main {
    static final class Cache<K, V> {
        private final Map<K, V> map = new LinkedHashMap<>();
        private final Function<K, V> loader;
        private int misses;

        Cache(Function<K, V> loader) { this.loader = loader; }

        V get(K key) {
            return map.computeIfAbsent(key, k -> { misses++; return loader.apply(k); });
        }
        int misses() { return misses; }
    }

    static <T> Optional<T> firstMatch(List<T> items, Function<T, Boolean> test) {
        for (T item : items) if (test.apply(item)) return Optional.of(item);
        return Optional.empty();
    }

    public static void main(String[] args) {
        Cache<String, Integer> tokenCounts = new Cache<>(text -> text.split(" ").length);
        int a = tokenCounts.get("hello generic world");       // no cast needed
        int b = tokenCounts.get("hello generic world");
        System.out.println(a + " " + b + " misses=" + tokenCounts.misses());

        Optional<String> model = firstMatch(List.of("bert", "gpt-small", "t5"), m -> m.startsWith("gpt"));
        System.out.println(model.orElse("none"));
    }
}` },
        output: R`
3 3 misses=1
gpt-small`,
        works: `<p>Inside <code>Cache</code>, <code>K</code> and <code>V</code> are placeholders; at the use site they become <code>String</code> and <code>Integer</code>, so <code>get</code> returns <code>Integer</code> and the compiler allows unboxing it into an <code>int</code>. For <code>firstMatch</code>, the compiler infers <code>T = String</code> from the list argument and then checks that the lambda fits <code>Function&lt;String, Boolean&gt;</code>.</p>`,
        steps: [
          "javac type-checks every use against the type arguments: <code>tokenCounts.get(42)</code> would be rejected because <code>42</code> is not a <code>String</code>.",
          "In the bytecode, <code>Cache.get</code> takes and returns <code>Object</code> (the erasure of <code>K</code> and <code>V</code>).",
          "At the call site javac inserts a <code>checkcast Integer</code> on the returned value, then <code>intValue()</code> to unbox it.",
          "Inference collects constraints from the arguments (<code>List&lt;String&gt;</code> means <code>T = String</code>) and from the target type, and solves them before checking the lambda body.",
        ],
        breaks: { t: "Using a primitive as a type argument", lang: "java", code: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<int> lengths = new ArrayList<>();
        lengths.add(3);
        System.out.println(lengths);
    }
}`, error: R`
Main.java:6: error: unexpected type
  required: reference
  found:    int`,
          why: `<p>After erasure (step 2), a type parameter becomes <code>Object</code> (or its bound), and an <code>int</code> is not an <code>Object</code>. So type arguments must be reference types. You use the wrapper <code>Integer</code> and pay for boxing, or a primitive-specialised API such as <code>int[]</code>, <code>IntStream</code> or a primitive collection library.</p>`,
          fix: R`
import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

public class Main {
    public static void main(String[] args) {
        List<Integer> lengths = new ArrayList<>();     // boxed
        lengths.add(3);
        int[] raw = IntStream.of(3, 5, 8).toArray();    // or stay primitive
        System.out.println(lengths + " " + raw.length);
    }
}` } },

      { t: "Type erasure: what survives at run time",
        body: `<p><b>Erasure</b> means the compiler checks generic types and then removes them: <code>List&lt;String&gt;</code> and <code>List&lt;Integer&gt;</code> are the same class, <code>ArrayList</code>, at run time. A type variable is replaced by its bound (<code>Object</code> if unbounded), and casts are inserted where values come out. Generic <i>declarations</i> (field types, method signatures, superclass type arguments) are kept as metadata in the class file and can be read by reflection, which is how Jackson and Spring find out that a field is a <code>List&lt;Order&gt;</code>. But an <i>object</i> does not know its type arguments. When code needs the type at run time, pass a <b>type token</b>: a <code>Class&lt;T&gt;</code> argument.</p>`,
        code: { title: "Example", java: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    static final class Registry {
        static <T> T create(Class<T> type) throws Exception {    // a type token carries T to run time
            return type.getDeclaredConstructor().newInstance();
        }
    }

    public static class Tokenizer {
        @Override public String toString() { return "Tokenizer instance"; }
    }

    public static void main(String[] args) throws Exception {
        List<String> names = new ArrayList<>();
        List<Integer> ids = new ArrayList<>();
        System.out.println(names.getClass() == ids.getClass());
        System.out.println(names.getClass().getName());

        Tokenizer t = Registry.create(Tokenizer.class);
        System.out.println(t);

        var field = Holder.class.getDeclaredField("items");
        System.out.println(field.getGenericType());   // declarations keep their generic signature
    }

    static class Holder { List<String> items; }
}` },
        output: R`
true
java.util.ArrayList
Tokenizer instance
java.util.List<java.lang.String>`,
        works: `<p>Both lists are plain <code>ArrayList</code> objects; nothing in them records <code>String</code> or <code>Integer</code>. The field declaration, however, carries a <code>Signature</code> attribute in the class file, so reflection can report <code>List&lt;String&gt;</code>. <code>create</code> can build an object of type <code>T</code> only because it was handed the <code>Class</code> object explicitly.</p>`,
        steps: [
          "javac checks every generic use, then erases: <code>List&lt;String&gt;</code> becomes <code>List</code>, <code>T</code> becomes <code>Object</code>, <code>T extends Comparable&lt;T&gt;</code> becomes <code>Comparable</code>.",
          "It inserts <code>checkcast</code> instructions where a generic value flows into a specific type, so type safety is still enforced, at those points.",
          "When a subclass overrides a generic method with a more specific type, javac also generates a synthetic <b>bridge method</b> with the erased signature, so dynamic dispatch still finds the override.",
          "Declarations are recorded in <code>Signature</code> attributes; reflection (<code>getGenericType</code>, <code>getGenericSuperclass</code>) reads them. Instances carry only their raw class.",
        ],
        breaks: { t: "Overloading on type arguments", lang: "java", code: R`
import java.util.List;

public class Main {
    static int total(List<String> words)  { return words.size(); }
    static int total(List<Integer> counts) { return counts.stream().mapToInt(Integer::intValue).sum(); }

    public static void main(String[] args) {
        System.out.println(total(List.of(1, 2, 3)));
    }
}`, error: R`
Main.java:5: error: name clash: total(List<Integer>) and total(List<String>) have the same erasure`,
          why: `<p>After step 1 both methods would be <code>total(List)</code> with the same descriptor, and a class file cannot contain two methods with the same name and descriptor. The compiler rejects the pair even though the generic signatures differ.</p>`,
          fix: R`
import java.util.List;

public class Main {
    static int wordCount(List<String> words)  { return words.size(); }
    static int sumCounts(List<Integer> counts) { return counts.stream().mapToInt(Integer::intValue).sum(); }

    public static void main(String[] args) {
        System.out.println(sumCounts(List.of(1, 2, 3)) + " " + wordCount(List.of("a", "b")));
    }
}` },
        fact: "Erasure was chosen in Java 5 (2004) for <b>migration compatibility</b>: new generic code had to call old non-generic libraries, and old code had to keep working with the newly generified collections, without recompiling everything. C# took the other path and keeps type arguments at run time (reified generics)." },

      { t: "Bounded type parameters",
        body: `<p>An unbounded <code>T</code> only offers <code>Object</code>'s methods. An <b>upper bound</b> (<code>&lt;T extends Number&gt;</code>) restricts which types are allowed and, in return, lets the code call the bound's methods (<code>doubleValue()</code>). Bounds can combine a class and interfaces: <code>&lt;T extends Number &amp; Comparable&lt;T&gt;&gt;</code>. The classic signature for "find the maximum" is <code>&lt;T extends Comparable&lt;? super T&gt;&gt;</code>: T must be comparable to itself or to one of its supertypes.</p>`,
        code: { title: "Example", java: R`
import java.util.List;

public class Main {
    record Candidate(String text, double score) implements Comparable<Candidate> {
        @Override public int compareTo(Candidate o) { return Double.compare(score, o.score); }
    }

    static <T extends Comparable<? super T>> T best(List<? extends T> items) {
        T best = items.get(0);
        for (T item : items) if (item.compareTo(best) > 0) best = item;   // allowed by the bound
        return best;
    }

    static <N extends Number> double mean(List<N> values) {
        double sum = 0;
        for (N v : values) sum += v.doubleValue();                          // a Number method
        return sum / values.size();
    }

    public static void main(String[] args) {
        System.out.println(best(List.of(3, 9, 4)));
        System.out.println(best(List.of("pear", "apple", "zucchini")));
        System.out.println(best(List.of(new Candidate("a", 0.2), new Candidate("b", 0.7))).text());
        System.out.println(mean(List.of(1, 2, 4)) + " " + mean(List.of(0.5f, 1.5f)));
    }
}` },
        output: R`
9
zucchini
b
2.3333333333333335 1.0`,
        works: `<p>Because <code>T</code> is bounded by <code>Comparable</code>, the compiler knows every <code>T</code> has <code>compareTo</code>, so <code>best</code> works for integers, strings and the record alike. The <code>mean</code> method accepts lists of any <code>Number</code> subtype, and the bound lets it call <code>doubleValue()</code>.</p>`,
        steps: [
          "At each call, the compiler infers <code>T</code> (<code>Integer</code>, <code>String</code>, <code>Candidate</code>) and checks it against the bound. <code>best(List.of(new Object()))</code> would be rejected.",
          "Erasure replaces <code>T</code> with its leftmost bound, <code>Comparable</code>, so <code>best</code> in bytecode takes a <code>List</code> and returns a <code>Comparable</code>.",
          "<code>item.compareTo(best)</code> compiles to <code>invokeinterface Comparable.compareTo(Object)</code>.",
          "For <code>Candidate</code>, javac generated a bridge method <code>compareTo(Object)</code> that casts and calls <code>compareTo(Candidate)</code>, so the erased call reaches the record's implementation.",
        ],
        breaks: { t: "Calling a method the type parameter does not promise", lang: "java", code: R`
import java.util.List;

public class Main {
    static <T> T best(List<T> items) {
        T best = items.get(0);
        for (T item : items) if (item.compareTo(best) > 0) best = item;
        return best;
    }

    public static void main(String[] args) {
        System.out.println(best(List.of(3, 9, 4)));
    }
}`, error: R`
Main.java:6: error: cannot find symbol
  symbol:   method compareTo(T)
  location: variable item of type T`,
          why: `<p>An unbounded <code>T</code> erases to <code>Object</code>, and the compiler type-checks the body for <i>every</i> possible <code>T</code>, not just for the <code>Integer</code> used in <code>main</code>. <code>Object</code> has no <code>compareTo</code>, so the call cannot be resolved. A bound is how the method promises that every <code>T</code> will have it.</p>`,
          fix: R`
import java.util.List;

public class Main {
    static <T extends Comparable<? super T>> T best(List<T> items) {
        T best = items.get(0);
        for (T item : items) if (item.compareTo(best) > 0) best = item;
        return best;
    }

    public static void main(String[] args) {
        System.out.println(best(List.of(3, 9, 4)));
    }
}` } },

      { t: "Invariance: why List<Object> is not a supertype of List<String>",
        body: `<p>Even though <code>String</code> is a subtype of <code>Object</code>, <code>List&lt;String&gt;</code> is <b>not</b> a subtype of <code>List&lt;Object&gt;</code>: generic types are <b>invariant</b>. If it were allowed, you could add an <code>Integer</code> through the <code>List&lt;Object&gt;</code> view into a list that other code believes holds only strings. Arrays made the opposite choice in Java 1.0: they are <b>covariant</b> (<code>String[]</code> is an <code>Object[]</code>), so the JVM must check every store into an array at run time and throw <code>ArrayStoreException</code> on a bad one. Generics move that check to compile time, where erasure would make it impossible to do at run time anyway.</p>`,
        code: { title: "Example", java: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        String[] words = {"a", "b"};
        Object[] view = words;              // arrays are covariant: allowed
        try {
            view[0] = 42;                   // checked at run time
        } catch (ArrayStoreException e) {
            System.out.println("ArrayStoreException: " + e.getMessage());
        }

        List<String> names = new ArrayList<>(List.of("ada"));
        List<? extends Object> readOnlyView = names;    // a wildcard is the safe way to widen
        Object first = readOnlyView.get(0);              // reading is fine
        System.out.println("read " + first + ", size " + readOnlyView.size());
    }
}` },
        output: R`
ArrayStoreException: java.lang.Integer
read ada, size 1`,
        works: `<p>The array really is a <code>String[]</code> object; the variable just views it as <code>Object[]</code>. The JVM remembers the array's component type and rejects storing an <code>Integer</code> into it. For the list, a wildcard type <code>List&lt;? extends Object&gt;</code> accepts a <code>List&lt;String&gt;</code> because the compiler then forbids adding anything through it.</p>`,
        steps: [
          "An array object records its component type at run time (<code>String</code>), because arrays are reified.",
          "Every <code>aastore</code> (store a reference into an array) checks that the value's class is assignable to the component type, and throws <code>ArrayStoreException</code> if not.",
          "A <code>List</code> object has no component type at run time (erasure), so the same check is impossible for generics.",
          "Therefore the compiler must prevent the unsafe assignment itself: <code>List&lt;String&gt;</code> to <code>List&lt;Object&gt;</code> is rejected, while the read-only wildcard view is allowed.",
        ],
        breaks: { t: "Passing a List<String> where a List<Object> is expected", lang: "java", code: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    static void logAll(List<Object> items) {
        for (Object o : items) System.out.println(o);
    }

    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("ada", "linus"));
        logAll(names);
    }
}`, error: R`
Main.java:11: error: method logAll in class Main cannot be applied to given types;
  required: List<Object>
  found:    List<String>
  reason: argument mismatch; List<String> cannot be converted to List<Object>`,
          why: `<p><code>logAll</code> declares <code>List&lt;Object&gt;</code>, which promises it may add any object to the list. If the call were allowed, <code>logAll</code> could add an <code>Integer</code> to a list the caller still types as <code>List&lt;String&gt;</code>, and step 3 means nothing at run time would stop it. So invariance is enforced at compile time.</p>`,
          fix: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    static void logAll(List<?> items) {             // "a list of some type": read-only for adds
        for (Object o : items) System.out.println(o);
    }

    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("ada", "linus"));
        logAll(names);
    }
}` } },

      { t: "Wildcards and PECS: producer extends, consumer super",
        body: `<p>Wildcards make APIs flexible without breaking safety. <code>List&lt;? extends Number&gt;</code> means "a list of some unknown subtype of Number": you can <b>read</b> <code>Number</code>s from it, but you cannot add (except <code>null</code>), because you do not know which subtype it holds. <code>List&lt;? super Integer&gt;</code> means "a list of Integer or some supertype": you can <b>add</b> <code>Integer</code>s to it, but reading gives only <code>Object</code>. Joshua Bloch's mnemonic <b>PECS</b>, "producer extends, consumer super", tells you which to use for a parameter: if it produces values for you, use <code>extends</code>; if it consumes values you give it, use <code>super</code>. <code>Collections.copy(List&lt;? super T&gt; dest, List&lt;? extends T&gt; src)</code> is the textbook example.</p>`,
        code: { title: "Example", java: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    static double sum(List<? extends Number> producer) {          // we only read from it
        double total = 0;
        for (Number n : producer) total += n.doubleValue();
        return total;
    }

    static void fillWithIds(List<? super Integer> consumer, int n) {   // we only write to it
        for (int i = 1; i <= n; i++) consumer.add(i);
    }

    static <T> void copy(List<? super T> dest, List<? extends T> src) {
        for (T item : src) dest.add(item);
    }

    public static void main(String[] args) {
        System.out.println(sum(List.of(1, 2, 3)) + " " + sum(List.of(0.5, 0.25)));

        List<Number> numbers = new ArrayList<>();
        List<Object> objects = new ArrayList<>();
        fillWithIds(numbers, 3);
        fillWithIds(objects, 2);
        System.out.println(numbers + " " + objects);

        List<Object> sink = new ArrayList<>(List.of("start"));
        copy(sink, List.of(7, 8));          // T = Integer: Integer producer, Object consumer
        System.out.println(sink);
    }
}` },
        output: R`
6.0 0.75
[1, 2, 3] [1, 2]
[start, 7, 8]`,
        works: `<p><code>sum</code> accepts <code>List&lt;Integer&gt;</code> and <code>List&lt;Double&gt;</code> because both are lists of some <code>Number</code> subtype, and it only reads. <code>fillWithIds</code> accepts <code>List&lt;Number&gt;</code> and <code>List&lt;Object&gt;</code> because an <code>Integer</code> can safely go into either. Without wildcards, each method would accept exactly one list type.</p>`,
        steps: [
          "For each wildcard the compiler invents a fresh, unknown type, called a <b>capture</b> (<code>CAP#1</code> in error messages).",
          "For <code>? extends Number</code>, <code>CAP#1</code> is some subtype of <code>Number</code>: <code>get</code> returns <code>CAP#1</code>, which is assignable to <code>Number</code>, so reads type-check.",
          "<code>add(CAP#1)</code> needs a value of the unknown type; no <code>Integer</code> or <code>Double</code> is known to be one, so adds are rejected.",
          "For <code>? super Integer</code>, <code>CAP#1</code> is some supertype of <code>Integer</code>, so an <code>Integer</code> is always assignable to it and adds type-check, while <code>get</code> only gives <code>Object</code>.",
        ],
        breaks: { t: "Adding to a producer list", lang: "java", code: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    static void addDefault(List<? extends Number> values) {
        values.add(0);
    }

    public static void main(String[] args) {
        addDefault(new ArrayList<Double>());
    }
}`, error: R`
Main.java:6: error: no suitable method found for add(int)
    method List.add(CAP#1) is not applicable
      (argument mismatch; int cannot be converted to CAP#1)`,
          why: `<p>The caller may pass a <code>List&lt;Double&gt;</code>, as <code>main</code> does. Adding an <code>Integer</code> to it would corrupt it, so step 3 rejects the add: the compiler cannot prove <code>0</code> belongs to the unknown <code>CAP#1</code>. If the method needs to add, the parameter is a consumer and should use <code>super</code>.</p>`,
          fix: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    static void addDefault(List<? super Integer> values) {   // consumer: super
        values.add(0);
    }

    public static void main(String[] args) {
        List<Number> numbers = new ArrayList<>();
        addDefault(numbers);
        System.out.println(numbers);
    }
}` },
        tip: "Use wildcards in parameters, not in return types. A method that returns <code>List&lt;? extends T&gt;</code> forces every caller to deal with the wildcard; return <code>List&lt;T&gt;</code> instead." },

      { t: "Raw types and heap pollution",
        body: `<p>A <b>raw type</b> is a generic type used without type arguments (<code>List</code> instead of <code>List&lt;String&gt;</code>). It exists only for compatibility with pre-2004 code, and it switches generic checking off. The compiler then reports an "unchecked" warning, and if you ignore it you can create <b>heap pollution</b>: a variable of type <code>List&lt;Integer&gt;</code> that actually refers to a list containing a <code>String</code>. Nothing fails when the bad element is inserted; the failure is a <code>ClassCastException</code> later, at a hidden cast javac inserted at some read site, possibly in a different module. Treat unchecked warnings as errors, and when you must interoperate with untyped code, wrap collections with <code>Collections.checkedList</code> so the bad insert fails immediately.</p>`,
        code: { title: "Example", java: R`
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Main {
    @SuppressWarnings({"rawtypes", "unchecked"})
    static void legacyPlugin(List target) {      // old code that knows nothing about generics
        target.add("not a number");
    }

    public static void main(String[] args) {
        List<Integer> scores = Collections.checkedList(new ArrayList<>(), Integer.class);
        scores.add(10);
        try {
            legacyPlugin(scores);
        } catch (ClassCastException e) {
            System.out.println("rejected at insert: " + e.getMessage());
        }
        System.out.println(scores);
    }
}` },
        output: R`
rejected at insert: Attempt to insert class java.lang.String element into collection with element type class java.lang.Integer
[10]`,
        works: `<p><code>checkedList</code> wraps the list in a view that stores the <code>Class</code> object (a type token) and checks every insert at run time. So the illegal <code>add</code> fails at the exact line that caused it, inside the plugin, instead of much later when someone reads the list.</p>`,
        steps: [
          "Passing <code>scores</code> to a raw <code>List</code> parameter is allowed; inside <code>legacyPlugin</code>, <code>add</code> is the erased <code>add(Object)</code>, so the compiler accepts a <code>String</code> (with an unchecked warning).",
          "The checked wrapper's <code>add</code> calls <code>Integer.class.isInstance(element)</code> before delegating to the real list.",
          "The <code>String</code> fails that test and a <code>ClassCastException</code> is thrown from the insert, leaving the list untouched.",
          "Without the wrapper, the <code>String</code> would be stored, and the next <code>int s = scores.get(1)</code> would fail at the <code>checkcast Integer</code> javac inserted there.",
        ],
        breaks: { t: "Pollution that fails far from its cause", lang: "java", code: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    @SuppressWarnings({"rawtypes", "unchecked"})
    static void legacyPlugin(List target) {
        target.add("not a number");          // succeeds silently
    }

    public static void main(String[] args) {
        List<Integer> scores = new ArrayList<>();
        scores.add(10);
        legacyPlugin(scores);
        System.out.println("size " + scores.size());
        int total = 0;
        for (int s : scores) total += s;     // the hidden cast fails here
        System.out.println(total);
    }
}`, error: R`
size 2
Exception in thread "main" java.lang.ClassCastException: class java.lang.String cannot be cast to class java.lang.Integer`,
          why: `<p>Step 1 lets the <code>String</code> in, and because of erasure the <code>ArrayList</code> cannot notice. The program carries on with a polluted list. The crash comes at the <code>checkcast</code> in the loop (step 4), with a stack trace that points at innocent code. In a real service the insert and the read can be in different requests or different teams' code.</p>`,
          fix: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    static void plugin(List<? super Integer> target) {   // typed: the compiler now protects the list
        target.add(0);
    }

    public static void main(String[] args) {
        List<Integer> scores = new ArrayList<>();
        scores.add(10);
        plugin(scores);
        int total = 0;
        for (int s : scores) total += s;
        System.out.println(total);
    }
}` },
        warn: "Generic varargs (<code>static &lt;T&gt; List&lt;T&gt; of(T... items)</code>) create a generic array, which is another source of heap pollution. Annotate such methods with <code>@SafeVarargs</code> only if they never store into the array or let it escape, as <code>List.of</code> and <code>Arrays.asList</code> do." },
    ],
    scenario: `<p>A feature store client library exposes <code>&lt;T&gt; T getFeature(String name, Class&lt;T&gt; type)</code> so callers get typed values despite erasure, and a batch API <code>void writeAll(Collection&lt;? extends Feature&gt; features)</code> so callers can pass a <code>List&lt;EmbeddingFeature&gt;</code> without copying. An older module still used raw <code>List</code> parameters; it once inserted a <code>Double</code> where an <code>Integer</code> was expected, and the <code>ClassCastException</code> surfaced hours later in a scoring job. The team turned <code>-Xlint:unchecked</code> warnings into errors (<code>-Werror</code>), replaced the raw types, and wrapped the one remaining legacy integration point in <code>Collections.checkedList</code>.</p>`,
    pitfalls: [
      "Using raw types (<code>List</code> instead of <code>List&lt;String&gt;</code>) and ignoring unchecked warnings.",
      "Expecting <code>List&lt;String&gt;</code> to be accepted where <code>List&lt;Object&gt;</code> is declared; use <code>List&lt;?&gt;</code> or <code>List&lt;? extends Object&gt;</code>.",
      "Trying <code>new T()</code>, <code>new T[n]</code> or <code>instanceof List&lt;String&gt;</code>; erasure makes them impossible, so pass a <code>Class&lt;T&gt;</code> or a factory.",
      "Using <code>extends</code> wildcards for parameters you need to add to, or <code>super</code> for ones you need to read typed values from (PECS).",
      "Returning wildcard types from public methods, pushing the complexity onto every caller.",
      "Overloading methods whose parameters differ only in type arguments; they clash after erasure.",
    ],
    why: [
      ["Why does Java use erasure?", "For migration compatibility in Java 5: generic and pre-generic code had to interoperate without recompiling the whole ecosystem, so the class files keep the old raw types and the compiler does the checking."],
      ["Why are arrays covariant but generics invariant?", "Arrays know their component type at run time, so the JVM can check each store and throw ArrayStoreException. Generic objects do not know their type arguments (erasure), so safety has to come from the compiler, which therefore cannot allow covariant assignment."],
      ["Why PECS?", "A producer only hands values to you, so any subtype is fine (extends). A consumer only receives values from you, so any supertype is fine (super). Using the right wildcard makes a method accept the widest range of argument types without losing type safety."],
    ],
    recall: [
      ["What does List&lt;String&gt; become after erasure?", "The raw type List; casts are inserted where elements are read."],
      ["How do you get T's class at run time?", "Pass a type token: a Class&lt;T&gt; parameter."],
      ["What can you do with a List&lt;? extends Number&gt;?", "Read Numbers from it; you cannot add anything except null."],
      ["What can you do with a List&lt;? super Integer&gt;?", "Add Integers to it; reads give only Object."],
      ["What is heap pollution?", "A variable of a parameterised type referring to an object that is not of that type, usually created through raw types or unchecked casts."],
      ["What exception do arrays throw for a bad covariant store?", "ArrayStoreException."],
    ],
    quiz: [
      { q: "What does this print?", lang: "java", code: R`
List<String> a = new ArrayList<>();
List<Integer> b = new ArrayList<>();
System.out.println(a.getClass() == b.getClass());`, choices: ["true", "false", "It does not compile", "It throws ClassCastException"], answer: 0, explain: "Type arguments are erased; both objects are instances of java.util.ArrayList." },
      { q: "Which parameter type lets a method add Integers to the list it receives and accept <code>List&lt;Number&gt;</code> and <code>List&lt;Object&gt;</code> as arguments?", choices: ["List<Integer>", "List<? extends Integer>", "List<? super Integer>", "List<?>"], answer: 2, explain: "The method consumes Integers, so by PECS it should use <code>super</code>. <code>List&lt;Integer&gt;</code> would reject <code>List&lt;Number&gt;</code>; <code>extends</code> and the unbounded wildcard forbid adding." },
      { q: "What does this print?", lang: "java", code: R`
Object[] arr = new String[2];
try {
    arr[0] = "ok";
    arr[1] = 1;
    System.out.println("stored");
} catch (ArrayStoreException e) {
    System.out.println("ASE " + arr[0]);
}`, choices: ["stored", "ASE ok", "ASE null", "It does not compile"], answer: 1, explain: "The array is a String[] at run time. Storing a String succeeds; storing an Integer fails the run-time check, after the first element was already stored." },
      { q: "Why does <code>static &lt;T&gt; T make() { return new T(); }</code> not compile?", choices: ["T might be abstract", "Because of erasure, the JVM does not know what T is at run time", "Generic methods cannot create objects", "new requires a public constructor"], answer: 1, explain: "<code>T</code> is erased to <code>Object</code>, so there is no class to instantiate. Pass a <code>Class&lt;T&gt;</code> or a <code>Supplier&lt;T&gt;</code> instead." },
    ],
  },

  /* ------------------------------------------------------------------ 6 */
  {
    id: "collections", title: "The collections framework and how it works inside",
    lead: "Choose the right collection and know its cost: List, Set, Map, Queue and Deque, ArrayList versus LinkedList, HashMap buckets, resizing and treeification, TreeMap and LRU caches, immutable collections, Comparators, fail-fast iterators and Java 21's sequenced collections.",
    body: `<p>The collections framework is a set of interfaces with several implementations each. Code should depend on the interface (<code>List</code>, <code>Map</code>) and choose the implementation at construction time.</p>
<table class="mini-table"><thead><tr><th>Interface</th><th>Default choice</th><th>Others and when</th></tr></thead><tbody>
<tr><td><code>List</code> (ordered, indexed)</td><td><code>ArrayList</code></td><td><code>LinkedList</code> almost never; <code>CopyOnWriteArrayList</code> for read-mostly lists shared between threads</td></tr>
<tr><td><code>Set</code> (no duplicates)</td><td><code>HashSet</code></td><td><code>LinkedHashSet</code> (insertion order), <code>TreeSet</code> (sorted), <code>EnumSet</code></td></tr>
<tr><td><code>Map</code> (key to value)</td><td><code>HashMap</code></td><td><code>LinkedHashMap</code> (insertion or access order, LRU), <code>TreeMap</code> (sorted, range queries), <code>EnumMap</code>, <code>ConcurrentHashMap</code></td></tr>
<tr><td><code>Queue</code> / <code>Deque</code></td><td><code>ArrayDeque</code></td><td><code>PriorityQueue</code> (heap), blocking queues for producer/consumer (chapter 9)</td></tr></tbody></table>
<p>Costs to remember: <code>ArrayList.get</code> is O(1), <code>add</code> at the end is amortised O(1), insert or remove in the middle is O(n). <code>HashMap</code> get and put are expected O(1). <code>TreeMap</code> operations are O(log n). <code>PriorityQueue</code> offer and poll are O(log n), peek is O(1).</p>`,
    sections: [
      { t: "The core interfaces in practice",
        body: `<p>Each interface describes behaviour: a <code>List</code> keeps order and allows duplicates, a <code>Set</code> rejects duplicates (as decided by <code>equals</code> or a comparator), a <code>Map</code> associates keys with values, a <code>Queue</code> hands out elements in some order (FIFO, or priority), and a <code>Deque</code> adds both ends, so it serves as a stack too. Java 21 added <b>sequenced collections</b> (JEP 431): <code>List</code>, <code>Deque</code>, <code>LinkedHashSet</code>, <code>LinkedHashMap</code>, <code>TreeSet</code> and <code>TreeMap</code> now share <code>getFirst()</code>, <code>getLast()</code>, <code>addFirst</code>, <code>removeLast</code> and <code>reversed()</code>, so you no longer write <code>list.get(list.size() - 1)</code>.</p>`,
        code: { title: "Example", java: R`
import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<String> history = new ArrayList<>(List.of("user: hi", "bot: hello", "user: price?"));
        history.add("bot: $10");
        System.out.println(history.getFirst() + " | " + history.getLast() + " | size " + history.size());
        System.out.println(history.reversed().get(0));              // a reversed view, not a copy

        Set<String> tags = new HashSet<>(List.of("java", "jvm", "spring", "java"));
        System.out.println("unique tags: " + tags.size());
        System.out.println(new TreeSet<>(tags));                      // sorted

        Map<String, Integer> wordCount = new TreeMap<>();
        for (String w : "to be or not to be".split(" ")) wordCount.merge(w, 1, Integer::sum);
        System.out.println(wordCount);

        Deque<String> stack = new ArrayDeque<>();
        stack.push("a");
        stack.push("b");
        Queue<String> queue = new ArrayDeque<>(List.of("job1", "job2"));
        System.out.println(stack.pop() + " " + queue.poll());       // LIFO vs FIFO

        PriorityQueue<Integer> topK = new PriorityQueue<>();         // a min-heap
        for (int score : new int[]{5, 1, 9, 7, 3}) {
            topK.offer(score);
            if (topK.size() > 2) topK.poll();                        // drop the smallest
        }
        System.out.println("top 2: " + new TreeSet<>(topK));
    }
}` },
        output: R`
user: hi | bot: $10 | size 4
bot: $10
unique tags: 3
[java, jvm, spring]
{be=2, not=1, or=1, to=2}
b job1
top 2: [7, 9]`,
        works: `<p>Each structure enforces its own rule: the set drops the second <code>"java"</code>, <code>TreeMap</code> keeps keys sorted, the deque used as a stack returns the last element pushed while the queue returns the first offered. The top-k loop keeps a heap of at most two elements whose root is the smallest, so anything smaller than the current top two is pushed out.</p>`,
        steps: [
          "<code>HashSet.add</code> delegates to an internal <code>HashMap.put(element, PRESENT)</code>; a duplicate finds an equal key and the set is unchanged.",
          "<code>TreeMap.merge</code> walks a red-black tree using <code>String.compareTo</code>, so keys come out in sorted order when iterated.",
          "<code>ArrayDeque</code> is a circular array with head and tail indexes: <code>push</code> and <code>pop</code> work at the head, <code>offer</code> and <code>poll</code> at opposite ends, all O(1).",
          "<code>PriorityQueue</code> is a binary heap in an array: <code>offer</code> sifts the new element up, <code>poll</code> removes the root and sifts the last element down, both O(log n).",
          "<code>history.reversed()</code> returns a view that maps index <code>i</code> to <code>size - 1 - i</code> on the original list, so no elements are copied.",
        ],
        breaks: { t: "remove(int) versus remove(Object) on a List<Integer>", lang: "java", code: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> ids = new ArrayList<>(List.of(1, 10, 20));
        ids.remove(1);            // meant: remove the id 1
        System.out.println(ids);
    }
}`, error: R`
[1, 20]`,
          why: `<p><code>List</code> has two overloads: <code>remove(int index)</code> and <code>remove(Object o)</code>. By the overload rules from chapter 3, phase 1 (no boxing) finds <code>remove(int)</code> applicable, so the compiler never considers boxing <code>1</code> to call <code>remove(Object)</code>. The element at index 1, the id 10, is removed.</p>`,
          fix: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> ids = new ArrayList<>(List.of(1, 10, 20));
        ids.remove(Integer.valueOf(1));     // the Object overload: remove by value
        System.out.println(ids);
    }
}` } },

      { t: "ArrayList versus LinkedList",
        body: `<p><code>ArrayList</code> stores references in one contiguous array. Random access is a single index computation, iteration walks memory sequentially (which CPU caches and prefetchers love), and when the array is full it is replaced by one about 1.5 times larger. <code>LinkedList</code> is a doubly linked list: every element is a separate node object with two extra pointers, so it uses several times more memory, <code>get(i)</code> must walk from one end, and iteration jumps around the heap. Its theoretical advantage, O(1) insertion at a known position, rarely matters in practice because you first have to walk to that position. For queues and stacks, <code>ArrayDeque</code> beats both.</p>`,
        code: { title: "Example", java: R`
import java.util.*;

public class Main {
    public static void main(String[] args) {
        // Simulate ArrayList's growth policy: when full, new capacity = old + old / 2
        int capacity = 10, grows = 0;
        long copied = 0;
        for (int size = 0; size < 1_000_000; size++) {
            if (size == capacity) { copied += size; capacity += capacity >> 1; grows++; }
        }
        System.out.println("grows=" + grows + " final capacity=" + capacity + " elements copied=" + copied);

        List<Integer> array = new ArrayList<>();
        List<Integer> linked = new LinkedList<>();
        for (int i = 0; i < 5; i++) { array.add(i * i); linked.add(i * i); }
        System.out.println(array.get(3) + " " + linked.get(3));   // same answer, very different work

        Deque<Integer> deque = new ArrayDeque<>(array);
        deque.addFirst(-1);
        System.out.println(deque.peekFirst() + " " + deque.peekLast());
    }
}` },
        output: R`
grows=29 final capacity=1215487 elements copied=2430972
9 9
-1 16`,
        works: `<p>Adding a million elements triggers only 29 reallocations, and the total number of element copies is about 2.4 per element, a constant. That is what "amortised O(1)" means: an occasional expensive copy, spread over many cheap appends. <code>array.get(3)</code> computes an address directly; <code>linked.get(3)</code> follows node pointers from the head.</p>`,
        steps: [
          "<code>new ArrayList&lt;&gt;()</code> starts with a shared empty array; the first <code>add</code> allocates room for 10 references.",
          "When <code>size == elementData.length</code>, <code>add</code> calls <code>grow</code>, which allocates a new array of <code>old + old &gt;&gt; 1</code> and copies the elements with <code>System.arraycopy</code> (a fast memory copy).",
          "<code>get(i)</code> checks the index against <code>size</code> and reads <code>elementData[i]</code>: one bounds check and one load.",
          "<code>LinkedList.get(i)</code> starts from the head if <code>i</code> is in the first half, otherwise from the tail, and follows <code>next</code> or <code>prev</code> pointers <code>i</code> times.",
        ],
        breaks: { t: "Confusing capacity with size", lang: "java", code: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> slots = new ArrayList<>(100);   // room for 100, but empty
        slots.set(5, "reserved");
        System.out.println(slots);
    }
}`, error: R`
Exception in thread "main" java.lang.IndexOutOfBoundsException: Index 5 out of bounds for length 0`,
          why: `<p>The constructor argument sets the size of the backing array (step 1), not the number of elements. The list's <code>size</code> is still 0, and <code>set</code> checks the index against <code>size</code> (step 3), not against the capacity. Initial capacity is only a performance hint that avoids reallocations.</p>`,
          fix: R`
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> slots = new ArrayList<>(Collections.nCopies(100, (String) null));  // 100 real elements
        slots.set(5, "reserved");
        System.out.println(slots.size() + " " + slots.get(5));
    }
}` } },

      { t: "HashMap internals: hashing, buckets, resizing and treeification",
        body: `<p>A <code>HashMap</code> is an array of <b>buckets</b> (the table), whose length is always a power of two (16 by default, allocated on the first <code>put</code>). To store a key it computes <code>key.hashCode()</code>, <b>spreads</b> it with <code>h ^ (h &gt;&gt;&gt; 16)</code> so the high bits influence the low bits, and keeps only the low bits: <code>index = hash &amp; (length - 1)</code>. Keys that land in the same bucket form a linked list. When the number of entries exceeds <code>length × loadFactor</code> (0.75 by default, so 12 for a table of 16) the table <b>doubles</b> and every entry moves to either its old index or old index plus the old length. If one bucket collects 8 or more entries and the table has at least 64 buckets, that bucket becomes a <b>red-black tree</b>, so a flood of colliding keys costs O(log n) per lookup instead of O(n).</p>`,
        diagram: D.raw(`<svg viewBox="0 0 560 200" role="img" aria-label="HashMap buckets">
<text x="20" y="22" class="dg-sub">table (length 16)</text>
<rect x="20" y="32" width="60" height="30" rx="4" class="dg-box acc"/><text x="50" y="47" class="dg-text" text-anchor="middle" dominant-baseline="middle">[0]</text>
<rect x="20" y="66" width="60" height="30" rx="4" class="dg-box"/><text x="50" y="81" class="dg-text" text-anchor="middle" dominant-baseline="middle">[1]</text>
<rect x="20" y="100" width="60" height="30" rx="4" class="dg-box"/><text x="50" y="115" class="dg-text" text-anchor="middle" dominant-baseline="middle">...</text>
<rect x="20" y="134" width="60" height="30" rx="4" class="dg-box acc"/><text x="50" y="149" class="dg-text" text-anchor="middle" dominant-baseline="middle">[9]</text>
<rect x="130" y="32" width="120" height="30" rx="6" class="dg-box vio"/><text x="190" y="47" class="dg-text" text-anchor="middle" dominant-baseline="middle">"Aa" = 1</text>
<rect x="290" y="32" width="120" height="30" rx="6" class="dg-box vio"/><text x="350" y="47" class="dg-text" text-anchor="middle" dominant-baseline="middle">"BB" = 2</text>
<rect x="130" y="134" width="120" height="30" rx="6" class="dg-box vio"/><text x="190" y="149" class="dg-text" text-anchor="middle" dominant-baseline="middle">"user:1"</text>
<path d="M80,47 L126,47 M250,47 L286,47 M80,149 L126,149" class="dg-arrow"/>
<text x="430" y="52" class="dg-sub">same hash: chained</text>
<text x="20" y="190" class="dg-sub">index = (h ^ (h &gt;&gt;&gt; 16)) &amp; (length - 1); a bucket with 8+ nodes becomes a red-black tree</text></svg>`),
        caption: "Colliding keys share a bucket and are told apart by equals.",
        code: { title: "Example", java: R`
import java.util.HashMap;
import java.util.Map;

public class Main {
    static int spread(int h) { return h ^ (h >>> 16); }     // what HashMap.hash does for a non-null key

    public static void main(String[] args) {
        int length = 16;                                     // default table length
        for (String key : new String[]{"user:1", "user:2", "Aa", "BB"}) {
            int h = key.hashCode();
            System.out.printf("%-7s hashCode=%-11d bucket=%d%n", key, h, spread(h) & (length - 1));
        }
        Map<String, Integer> m = new HashMap<>();
        m.put("Aa", 1);
        m.put("BB", 2);                                      // same hashCode as "Aa": same bucket
        System.out.println(m.get("Aa") + " " + m.get("BB") + " size=" + m.size());
        System.out.println("resize after " + (int) (length * 0.75f) + " entries");
    }
}` },
        output: R`
user:1  hashCode=-836031422  bucket=9
user:2  hashCode=-836031421  bucket=8
Aa      hashCode=2112        bucket=0
BB      hashCode=2112        bucket=0
1 2 size=2
resize after 12 entries`,
        works: `<p><code>"Aa"</code> and <code>"BB"</code> have exactly the same <code>hashCode</code> (<code>'A' * 31 + 'a'</code> equals <code>'B' * 31 + 'B'</code>, both 2112), so they share bucket 0. The map still returns the right value for each because, within a bucket, it compares hashes and then calls <code>equals</code>. Keys whose hash codes differ by one (<code>user:1</code>, <code>user:2</code>) land in different buckets.</p>`,
        steps: [
          "<code>put(k, v)</code> computes <code>hash = h ^ (h &gt;&gt;&gt; 16)</code>. Without spreading, keys that differ only in high bits would all collide in a small table, because only the low bits are used.",
          "The bucket index is <code>hash &amp; (length - 1)</code>, a cheap bit mask that works because the length is a power of two.",
          "In the bucket, each node stores its key's hash. A lookup compares the stored hash first, then <code>==</code>, then <code>equals</code>.",
          "After an insert, if <code>++size &gt; threshold</code> the table doubles. Each entry's new index differs from the old one only in the newly used bit, so it either stays or moves up by the old length.",
          "If a bucket's chain reaches 8 nodes and the table has at least 64 buckets, it is converted to a tree ordered by hash (and by <code>compareTo</code> when keys are <code>Comparable</code>); with a smaller table, the map resizes instead.",
        ],
        breaks: { t: "Mutating a key after inserting it", lang: "java", code: R`
import java.util.HashMap;
import java.util.Map;

public class Main {
    static final class Query {
        String text;
        Query(String text) { this.text = text; }
        @Override public boolean equals(Object o) { return o instanceof Query q && q.text.equals(text); }
        @Override public int hashCode() { return text.hashCode(); }
    }

    public static void main(String[] args) {
        Map<Query, String> cache = new HashMap<>();
        Query q = new Query("what is java");
        cache.put(q, "a language");
        q.text = "what is kotlin";                       // the key changes while inside the map
        System.out.println(cache.get(q));
        System.out.println(cache.get(new Query("what is java")));
        System.out.println(cache.size());
    }
}`, error: R`
null
null
1`,
          why: `<p>The entry was filed in the bucket for the hash of <code>"what is java"</code>, and the node stores that old hash. <code>get(q)</code> now hashes <code>"what is kotlin"</code> and looks in a different bucket (step 2). <code>get(new Query("what is java"))</code> finds the right bucket and a matching stored hash, but <code>equals</code> compares against the mutated text and fails (step 3). The entry is unreachable but still counted: a memory leak.</p>`,
          fix: R`
import java.util.HashMap;
import java.util.Map;

public class Main {
    record Query(String text) {}                      // immutable: the hash can never change

    public static void main(String[] args) {
        Map<Query, String> cache = new HashMap<>();
        cache.put(new Query("what is java"), "a language");
        System.out.println(cache.get(new Query("what is java")));
    }
}` },
        fact: "Because strings like \"Aa\" and \"BB\" collide, an attacker can generate millions of distinct strings with the same <code>hashCode</code>. Before Java 8, sending them as HTTP form parameters could turn a <code>HashMap</code> into a long linked list and pin a server's CPU (the 2011 \"hash flooding\" attacks on web frameworks). Java 8's JEP 180 added the tree bins described above, which bound the damage." },

      { t: "TreeMap, LinkedHashMap and an LRU cache",
        body: `<p><code>TreeMap</code> keeps keys sorted in a red-black tree, so besides get and put it answers <b>navigation</b> queries in O(log n): <code>floorKey</code> (greatest key at or below), <code>ceilingKey</code>, <code>headMap</code>, <code>tailMap</code>, <code>subMap</code>, <code>firstKey</code>. That makes it ideal for tiers, time windows and ranges. <code>LinkedHashMap</code> is a <code>HashMap</code> whose entries are also linked in a list, in insertion order or, if you ask for it, in <b>access order</b>. Combined with the <code>removeEldestEntry</code> hook, that is a complete least-recently-used (LRU) cache in a dozen lines. Both are sequenced maps in Java 21: <code>firstEntry()</code>, <code>lastEntry()</code>, <code>pollFirstEntry()</code> and <code>reversed()</code>.</p>`,
        code: { title: "Example", java: R`
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;

public class Main {
    static final class LruCache<K, V> extends LinkedHashMap<K, V> {
        private final int maxEntries;

        LruCache(int maxEntries) {
            super(16, 0.75f, true);                 // true: order by access, not insertion
            this.maxEntries = maxEntries;
        }

        @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
            return size() > maxEntries;             // checked after every put
        }
    }

    public static void main(String[] args) {
        TreeMap<Integer, String> tiers = new TreeMap<>(Map.of(0, "free", 1_000, "basic", 100_000, "pro"));
        for (int tokens : new int[]{500, 1_000, 250_000}) {
            System.out.println(tokens + " tokens -> " + tiers.floorEntry(tokens).getValue());
        }
        System.out.println(tiers.headMap(1_000, true).keySet() + " first=" + tiers.firstKey());

        LruCache<String, String> cache = new LruCache<>(2);
        cache.put("q1", "a1");
        cache.put("q2", "a2");
        cache.get("q1");                            // q1 becomes the most recently used
        cache.put("q3", "a3");                      // over capacity: evict the eldest, q2
        System.out.println(cache.keySet() + " eldest=" + cache.firstEntry().getKey());
    }
}` },
        output: R`
500 tokens -> free
1000 tokens -> basic
250000 tokens -> pro
[0, 1000] first=0
[q1, q3] eldest=q1`,
        works: `<p><code>floorEntry(250_000)</code> walks the tree to the greatest key not above 250,000, which is 100,000, so the tier lookup is one call instead of a chain of <code>if</code>s. In the cache, reading <code>q1</code> moves it to the end of the access-order list, so when <code>q3</code> pushes the size to 3, the head of the list (the least recently used, <code>q2</code>) is evicted.</p>`,
        steps: [
          "<code>TreeMap.floorEntry(k)</code> descends from the root: go left when the node key is larger than <code>k</code>, go right, remembering the node as the best candidate so far, when it is smaller, and stop at once on an equal key.",
          "<code>LinkedHashMap</code> entries are <code>HashMap</code> nodes with extra <code>before</code> and <code>after</code> pointers forming a doubly linked list.",
          "With <code>accessOrder = true</code>, every <code>get</code> or <code>put</code> of an existing key unlinks the entry and relinks it at the tail.",
          "After inserting a new entry, <code>put</code> calls <code>removeEldestEntry(head)</code>; returning true removes the head, the least recently used entry.",
        ],
        breaks: { t: "A comparator that is inconsistent with equals", lang: "java", code: R`
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        Set<String> models = new TreeSet<>(Comparator.comparingInt(String::length));
        models.addAll(List.of("gpt", "bert", "t5", "xyz"));
        System.out.println(models);
    }
}`, error: R`
[t5, gpt, bert]`,
          why: `<p>Sorted collections never call <code>equals</code>: they decide that two elements are the same when <code>compare</code> returns 0 (step 1 stops at a node whose comparison is 0). <code>"xyz"</code> has the same length as <code>"gpt"</code>, so the set considers it a duplicate and drops it silently.</p>`,
          fix: R`
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        Set<String> models = new TreeSet<>(Comparator.comparingInt(String::length)
                .thenComparing(Comparator.naturalOrder()));      // break ties so only equal strings compare as 0
        models.addAll(List.of("gpt", "bert", "t5", "xyz"));
        System.out.println(models);
    }
}` },
        tip: "For a production cache with expiry, size limits by weight and statistics, use the Caffeine library rather than <code>LinkedHashMap</code>; the LRU above is not thread-safe." },

      { t: "Immutable collections and Comparators",
        body: `<p><code>List.of</code>, <code>Set.of</code> and <code>Map.of</code> (Java 9) create <b>unmodifiable</b> collections: every mutator throws <code>UnsupportedOperationException</code>, they reject <code>null</code> elements, keys and values, and <code>Set.of</code> and <code>Map.of</code> reject duplicates. <code>List.copyOf</code> makes an unmodifiable copy (or returns the argument if it is already one). <code>Collections.unmodifiableList</code> is different: it is a read-only <b>view</b> of a list that can still change underneath. <code>Stream.toList()</code> (Java 16) also returns an unmodifiable list.</p>
<p>A <b>Comparator</b> defines an ordering. Build them with the static factories and combinators: <code>Comparator.comparing(Doc::score)</code>, <code>.reversed()</code>, <code>.thenComparing(...)</code>, <code>Comparator.nullsLast(...)</code>.</p>`,
        code: { title: "Example", java: R`
import java.util.*;

public class Main {
    record Doc(String id, double score, Integer rank) {}

    public static void main(String[] args) {
        List<Doc> docs = new ArrayList<>(List.of(
                new Doc("d1", 0.82, 2), new Doc("d2", 0.95, null), new Doc("d3", 0.82, 1)));
        docs.sort(Comparator.comparingDouble(Doc::score).reversed()
                .thenComparing(Doc::rank, Comparator.nullsLast(Comparator.naturalOrder())));
        docs.forEach(d -> System.out.println(d.id() + " " + d.score() + " " + d.rank()));

        List<String> frozen = List.of("a", "b");
        try {
            frozen.add("c");
        } catch (UnsupportedOperationException e) {
            System.out.println("List.of is unmodifiable");
        }
        try {
            List.of("a", null);
        } catch (NullPointerException e) {
            System.out.println("List.of rejects null");
        }
        Map<String, Integer> limits = Map.of("free", 10, "pro", 100);
        System.out.println(limits.get("pro") + " " + Map.copyOf(limits).equals(limits));
    }
}` },
        output: R`
d2 0.95 null
d3 0.82 1
d1 0.82 2
List.of is unmodifiable
List.of rejects null
100 true`,
        works: `<p>The comparator first orders by score, highest first. <code>d1</code> and <code>d3</code> tie on 0.82, so the second key, rank, breaks the tie, with <code>nullsLast</code> making a missing rank safe. <code>List.of</code> returns a special compact implementation whose mutators simply throw.</p>`,
        steps: [
          "<code>Comparator.comparingDouble(Doc::score)</code> builds a lambda that extracts the scores of two docs and calls <code>Double.compare</code>.",
          "<code>reversed()</code> wraps it to swap the arguments; <code>thenComparing</code> wraps the result to consult the second comparator only when the first returns 0.",
          "<code>List.sort</code> on an <code>ArrayList</code> sorts its array with TimSort, a stable merge sort, so equal elements keep their relative order.",
          "<code>List.of(...)</code> checks each element for null while building an internal immutable list class (<code>ImmutableCollections.ListN</code>), whose <code>add</code> throws <code>UnsupportedOperationException</code>.",
        ],
        breaks: { t: "An unmodifiable view is not a copy", lang: "java", code: R`
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> backing = new ArrayList<>(List.of("allow:read"));
        List<String> granted = Collections.unmodifiableList(backing);   // looks safe to hand out
        backing.add("allow:admin");
        System.out.println(granted);
    }
}`, error: R`
[allow:read, allow:admin]`,
          why: `<p><code>unmodifiableList</code> returns a wrapper that forwards every read to <code>backing</code> and throws on writes made through the wrapper. Nothing stops writes through <code>backing</code> itself, and the view reflects them. Code that stored <code>granted</code> as a snapshot of permissions now sees a permission it never had.</p>`,
          fix: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> backing = new ArrayList<>(List.of("allow:read"));
        List<String> granted = List.copyOf(backing);   // an independent, unmodifiable snapshot
        backing.add("allow:admin");
        System.out.println(granted);
    }
}` } },

      { t: "Fail-fast iterators and ConcurrentModificationException",
        body: `<p>The iterators of <code>ArrayList</code>, <code>HashMap</code> and most other non-concurrent collections are <b>fail-fast</b>: if the collection is structurally modified (an element added or removed) during iteration by anything other than the iterator itself, the next call to the iterator throws <code>ConcurrentModificationException</code>. Despite the name, this usually happens in a single thread, typically when removing inside a for-each loop. The check is a best-effort bug detector, not a thread-safety mechanism. To remove while iterating, use <code>Iterator.remove</code>, <code>removeIf</code>, or collect the changes and apply them afterwards. For collections shared between threads, use the concurrent collections from chapter 9, whose iterators are weakly consistent and never throw this exception.</p>`,
        code: { title: "Example", java: R`
import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<String> jobs = new ArrayList<>(List.of("ok-1", "failed-2", "ok-3", "failed-4"));
        jobs.removeIf(j -> j.startsWith("failed"));          // safe bulk removal
        System.out.println(jobs);

        List<String> queue = new ArrayList<>(List.of("a", "skip", "b"));
        for (Iterator<String> it = queue.iterator(); it.hasNext(); ) {
            if (it.next().equals("skip")) it.remove();          // remove through the iterator
        }
        System.out.println(queue);

        Map<String, Integer> counts = new HashMap<>(Map.of("x", 1, "y", 0));
        counts.values().removeIf(v -> v == 0);                 // views write through to the map
        System.out.println(counts);
    }
}` },
        output: R`
[ok-1, ok-3]
[a, b]
{x=1}`,
        works: `<p><code>removeIf</code> is implemented inside <code>ArrayList</code>: it marks the elements to remove and then compacts the array in a single pass, so it is both safe and O(n). <code>Iterator.remove</code> removes the last returned element and updates the iterator's own bookkeeping, so the iteration stays consistent.</p>`,
        steps: [
          "Every structural change to an <code>ArrayList</code> increments its <code>modCount</code> field.",
          "When an iterator is created it copies <code>modCount</code> into <code>expectedModCount</code>.",
          "Each <code>next()</code> first checks <code>modCount == expectedModCount</code> and throws <code>ConcurrentModificationException</code> if they differ.",
          "<code>it.remove()</code> calls the list's <code>remove</code> and then sets <code>expectedModCount = modCount</code> and moves its cursor back, so the next check passes.",
        ],
        breaks: { t: "Removing inside a for-each loop", lang: "java", code: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> jobs = new ArrayList<>(List.of("ok-1", "failed-2", "ok-3", "ok-4"));
        for (String job : jobs) {
            if (job.startsWith("failed")) jobs.remove(job);   // modifies the list behind the iterator
        }
        System.out.println(jobs);
    }
}`, error: R`
Exception in thread "main" java.util.ConcurrentModificationException`,
          why: `<p>A for-each loop is compiled to an <code>Iterator</code>. <code>jobs.remove(job)</code> goes to the list directly, so <code>modCount</code> changes but the iterator's <code>expectedModCount</code> does not (steps 1 to 3). The next <code>next()</code> detects the mismatch and throws. (Oddly, removing the second-to-last element does not throw: <code>hasNext()</code> returns false first and the last element is silently skipped, which is worse.)</p>`,
          fix: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> jobs = new ArrayList<>(List.of("ok-1", "failed-2", "ok-3", "ok-4"));
        jobs.removeIf(job -> job.startsWith("failed"));
        System.out.println(jobs);
    }
}` } },
    ],
    scenario: `<p>A semantic-cache layer in front of an LLM API stores answers keyed by a normalised prompt. Version one used a <code>HashMap</code> with a mutable <code>Prompt</code> key that the request pipeline later trimmed in place, so cached answers became unreachable and memory grew until the pod was killed. Version two used an immutable <code>record</code> key and a <code>LinkedHashMap</code> in access order with <code>removeEldestEntry</code> to cap it at 50,000 entries, then moved to Caffeine once multiple threads shared it. Pricing tiers for usage-based billing moved from a chain of <code>if</code> statements to a <code>TreeMap</code> with <code>floorEntry</code>, and a nightly cleanup job that removed expired sessions inside a for-each loop was fixed with <code>removeIf</code> after it crashed with <code>ConcurrentModificationException</code>.</p>`,
    pitfalls: [
      "Calling <code>remove(1)</code> on a <code>List&lt;Integer&gt;</code> and removing by index instead of by value.",
      "Using mutable objects as <code>HashMap</code> keys or <code>HashSet</code> elements and changing them after insertion.",
      "Defining a <code>TreeSet</code> or <code>TreeMap</code> comparator that returns 0 for elements that are not equal, silently dropping them.",
      "Treating <code>Collections.unmodifiableList</code> as a snapshot; it is a view of a list that can still change.",
      "Removing from a collection inside a for-each loop instead of using <code>removeIf</code> or <code>Iterator.remove</code>.",
      "Choosing <code>LinkedList</code> for performance; <code>ArrayList</code> or <code>ArrayDeque</code> is almost always faster.",
      "Relying on <code>HashMap</code> or <code>HashSet</code> iteration order, which is unspecified and changes when the table resizes.",
    ],
    why: [
      ["Why is the HashMap table length always a power of two?", "So the bucket index can be computed with a bit mask (hash &amp; (length - 1)) instead of a slower modulo, and so resizing splits each bucket cleanly into two by one extra bit. Spreading the hash (h ^ h &gt;&gt;&gt; 16) compensates for using only the low bits."],
      ["Why are iterators fail-fast?", "A collection changed behind an iterator's back can make it skip elements, return one twice or read past the end. Checking a modification counter turns that silent corruption into an immediate exception at the bug, at the cost of one int comparison per step."],
      ["Why does ArrayList grow by 1.5x rather than by a fixed amount?", "Growing by a constant factor makes the total copying work proportional to the number of elements, so appends are amortised O(1). Growing by a fixed amount would make it quadratic. A factor of 1.5 wastes less memory than 2 while keeping the amortised cost constant."],
    ],
    recall: [
      ["Default HashMap capacity and load factor?", "16 buckets and 0.75, so it resizes when the 13th entry is added."],
      ["When does a HashMap bucket become a tree?", "When it reaches 8 entries and the table has at least 64 buckets; otherwise the map resizes."],
      ["How do you build an LRU cache from the JDK?", "Extend LinkedHashMap with accessOrder = true and override removeEldestEntry to return size() &gt; max."],
      ["What does TreeMap.floorKey(k) return?", "The greatest key less than or equal to k, or null."],
      ["What do List.of collections reject?", "Any modification, and null elements; Set.of and Map.of also reject duplicates."],
      ["What did Java 21's sequenced collections add?", "A common interface for collections with a defined order: getFirst, getLast, addFirst, addLast, removeFirst, removeLast and reversed (and firstEntry, lastEntry, pollFirstEntry for maps)."],
    ],
    quiz: [
      { q: "What does this print?", lang: "java", code: R`
List<Integer> xs = new ArrayList<>(List.of(1, 2, 3));
xs.remove(1);
System.out.println(xs);`, choices: ["[2, 3]", "[1, 3]", "[1, 2]", "It throws an exception"], answer: 1, explain: "remove(int index) is chosen in overload phase 1 without boxing, so the element at index 1 (the value 2) is removed." },
      { q: "What does this print?", lang: "java", code: R`
Set<String> s = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
s.add("Java");
s.add("JAVA");
s.add("jvm");
System.out.println(s);`, choices: ["[JAVA, Java, jvm]", "[Java, jvm]", "[JAVA, jvm]", "[java, jvm]"], answer: 1, explain: "The comparator says Java and JAVA compare as 0, so the TreeSet treats the second as a duplicate and keeps the first one inserted." },
      { q: "You need a map that iterates keys in the order they were first inserted. Which do you choose?", choices: ["HashMap", "TreeMap", "LinkedHashMap", "EnumMap"], answer: 2, explain: "LinkedHashMap links entries in insertion order (or access order if requested). HashMap order is unspecified; TreeMap is sorted by key." },
      { q: "With default settings, which put into an empty HashMap triggers the first resize from 16 to 32 buckets?", choices: ["The 8th", "The 12th", "The 13th", "The 17th"], answer: 2, explain: "The threshold is 16 × 0.75 = 12. The map resizes when the size exceeds the threshold, which happens on the 13th distinct key." },
    ],
  },
  /* CHAPTERS-END */
  ],
  cheats: [
    ["JDK and JVM", "javac → .class bytecode (major 65 = Java 21) · class loaders: bootstrap, platform, app · lazy init on first active use · interpreter + C1/C2 JIT · java Main.java · jshell · LTS: 17, 21, 25"],
    ["Types", "8 primitives by value · references point to heap objects · Integer cache -128..127, compare with equals · String immutable, pooled literals · StringBuilder in loops · Math.addExact · BigDecimal(\"0.1\") for money"],
    ["Control flow", "switch expressions with -&gt; and yield · instanceof patterns · switch patterns with when guards · record patterns · sealed types make switches exhaustive · Java passes references by value"],
    ["OOP", "private fields + constructors validate · dynamic dispatch on runtime type · default/static/private interface methods · equals and hashCode together · records for data · enums with fields · sealed permits"],
    ["Generics", "erasure: List&lt;String&gt; is List at run time · &lt;T extends Comparable&lt;? super T&gt;&gt; · List&lt;Object&gt; is not a supertype of List&lt;String&gt; · PECS: extends to read, super to write · avoid raw types"],
    ["Collections", "ArrayList by default · HashMap: hash spread, 0.75 load factor, resize ×2, treeify at 8 · TreeMap sorted · LinkedHashMap(access order) for LRU · List.of immutable · Comparator.comparing().thenComparing() · getFirst/reversed (21)"],
    ["Exceptions", "checked vs unchecked · try-with-resources closes in reverse, getSuppressed() · chain with a cause · catch where you can act · never swallow InterruptedException: restore the flag"],
    ["Functional", "lambdas capture effectively final locals · Function, Supplier, Consumer, Predicate · method references · streams are lazy until a terminal op · groupingBy, toMap merge · Optional as a return type · parallel only for CPU-bound, associative work"],
    ["Concurrency", "ExecutorService + Future.get · CompletableFuture thenCompose/thenCombine/exceptionally · synchronized = exclusion + visibility · volatile = visibility, not atomicity · happens-before · AtomicX, LongAdder · computeIfAbsent · virtual threads per task, avoid pinning on 21"],
    ["Inside the JVM", "heap, stacks, metaspace, code cache · GC roots and reachability · G1 default, ZGC for low latency · init order: super first, fields, then body · tiered JIT, escape analysis · JFR + jcmd · -Xmx or MaxRAMPercentage"],
    ["I/O, HTTP, JSON", "Path + Files, close Files.lines/walk · name the charset (UTF-8) · one shared HttpClient with timeouts, check statusCode() · avoid Java serialisation, ObjectInputFilter if forced · Jackson ObjectMapper, records since 2.12"],
    ["Build and test", "src/main/java, src/test/java · Maven phases validate → deploy · scopes compile/provided/runtime/test · nearest wins, pin with a BOM · JUnit 5 + AssertJ + Mockito · java -jar needs Main-Class · module-info: requires, exports, opens"],
  ],
  projects: [
    ["Concurrent embedding batcher", "Read documents from a folder with java.nio.file, chunk them, and call a local or mock embedding endpoint with HttpClient on virtual threads, using a bounded queue for back-pressure, retries with back-off on 429 and 503, and a custom JFR event per call."],
    ["Thread-safe model cache", "Build a cache that loads each model once with ConcurrentHashMap.computeIfAbsent, evicts least-recently-used entries (LinkedHashMap with access order behind a lock), expires entries using an injected Clock, and prove it with JUnit 5 and AssertJ tests, including a concurrent test with a CountDownLatch."],
    ["Typed LLM client", "Model chat requests and responses as records and sealed interfaces, serialise them with Jackson, stream tokens with BodyHandlers.ofLines, map HTTP errors to a small exception hierarchy, and test the service layer with Mockito against a ModelClient interface."],
    ["Mini test framework", "Write your own @Test, @BeforeEach and @ParameterizedTest annotations and a runner that discovers them by reflection, creates a fresh instance per test, reports pass, fail and error, and times each test."],
    ["JVM investigation lab", "Write a small service with a deliberate memory leak and a lock-contention hot spot, run it with GC logging and JFR, find both problems in the heap dump and JDK Mission Control, then compare G1 and generational ZGC pause times under load."],
  ],
  resources: [
    ["dev.java: Learn Java (official tutorials)", "https://dev.java/learn/"],
    ["Java SE 21 API documentation", "https://docs.oracle.com/en/java/javase/21/docs/api/"],
    ["Java Language and JVM Specifications", "https://docs.oracle.com/javase/specs/", "JLS chapter 17 defines the memory model"],
    ["JEP index (OpenJDK)", "https://openjdk.org/jeps/0", "the design notes behind every new feature"],
    ["JEP 444: Virtual Threads", "https://openjdk.org/jeps/444"],
    ["Java SE 21 GC tuning guide", "https://docs.oracle.com/en/java/javase/21/gctuning/"],
    ["JMM Pragmatics (Aleksey Shipilev)", "https://shipilev.net/blog/2014/jmm-pragmatics/", "a deep, practical tour of the Java Memory Model"],
    ["JDK Mission Control", "https://openjdk.org/projects/jmc/", "analyse JFR recordings"],
    ["Maven: introduction to the build lifecycle", "https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html"],
    ["Gradle: building Java projects", "https://docs.gradle.org/current/userguide/building_java_projects.html"],
    ["JUnit 5 user guide", "https://junit.org/junit5/docs/current/user-guide/"],
    ["AssertJ documentation", "https://assertj.github.io/doc/"],
    ["Mockito", "https://site.mockito.org/"],
    ["Jackson databind", "https://github.com/FasterXML/jackson-databind"],
  ],
});
})();
