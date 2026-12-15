/* Subject: Core Java, part 2 (chapters 7-12). Appends to the subject registered in java.js. */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subj("java-core").chapters.push(

  /* ------------------------------------------------------------------ 7 */
  {
    id: "exceptions", title: "Exceptions and resources",
    lead: "How Java reports and propagates failure: the Throwable hierarchy, checked versus unchecked exceptions, what try, catch and finally compile to, try-with-resources and suppressed exceptions, exception chaining, and designing errors for a service.",
    body: `<p>An exception is an object (a subclass of <code>Throwable</code>) that is <b>thrown</b> to abandon the current computation and <b>propagates</b> up the call stack, frame by frame, until a matching <code>catch</code> handles it. If nothing catches it, the thread dies and the default handler prints the stack trace. When the exception object is created, the JVM records a <b>stack trace</b> of the frames that were active, which is the most useful debugging information Java gives you.</p>`,
    sections: [
      { t: "The hierarchy: checked and unchecked exceptions",
        body: `<p><code>Throwable</code> has two branches. <code>Error</code> means the JVM or environment is in trouble (<code>OutOfMemoryError</code>, <code>StackOverflowError</code>); applications normally do not catch these. <code>Exception</code> covers everything a program might handle. Its subclass <code>RuntimeException</code> and its descendants are <b>unchecked</b>: usually bugs or violated preconditions (<code>NullPointerException</code>, <code>IllegalArgumentException</code>, <code>IndexOutOfBoundsException</code>). Every other <code>Exception</code> is <b>checked</b>: the compiler requires that a method either catches it or declares it with <code>throws</code>. Checked exceptions model recoverable conditions outside the program's control, such as I/O failures (<code>IOException</code>) or interruption (<code>InterruptedException</code>).</p>`,
        diagram: D.raw(`<svg viewBox="0 0 560 200" role="img" aria-label="exception hierarchy">
<rect x="220" y="10" width="120" height="34" rx="8" class="dg-box hi"/><text x="280" y="27" class="dg-text" text-anchor="middle" dominant-baseline="middle">Throwable</text>
<rect x="60" y="80" width="140" height="34" rx="8" class="dg-box"/><text x="130" y="97" class="dg-text" text-anchor="middle" dominant-baseline="middle">Error</text>
<rect x="340" y="80" width="140" height="34" rx="8" class="dg-box acc"/><text x="410" y="97" class="dg-text" text-anchor="middle" dominant-baseline="middle">Exception (checked)</text>
<rect x="250" y="150" width="150" height="34" rx="8" class="dg-box vio"/><text x="325" y="167" class="dg-text" text-anchor="middle" dominant-baseline="middle">RuntimeException</text>
<rect x="420" y="150" width="130" height="34" rx="8" class="dg-box acc"/><text x="485" y="167" class="dg-text" text-anchor="middle" dominant-baseline="middle">IOException ...</text>
<path d="M260,44 L150,80 M300,44 L400,80 M390,114 L330,150 M430,114 L480,150" class="dg-arrow"/>
<text x="130" y="135" class="dg-sub" text-anchor="middle">unchecked: OOM, StackOverflow</text>
<text x="325" y="196" class="dg-sub" text-anchor="middle">unchecked: NPE, IllegalArgument</text></svg>`),
        caption: "Error and RuntimeException subtrees are unchecked; everything else under Exception is checked.",
        code: { title: "Example", java: R`
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;

public class Main {
    static String readConfig(Path path) throws IOException {      // checked: callers must handle it
        return Files.readString(path);
    }

    public static void main(String[] args) {
        try {
            readConfig(Path.of("does-not-exist.yaml"));
        } catch (NoSuchFileException e) {                          // most specific first
            System.out.println("missing file: " + e.getFile());
        } catch (IOException e) {
            System.out.println("other I/O problem: " + e);
        }

        try {
            Object o = "text";
            Integer i = (Integer) o;                                // unchecked: this is a bug
        } catch (ClassCastException | ArithmeticException e) {     // multi-catch
            System.out.println("unchecked: " + e.getClass().getSimpleName());
        }

        Throwable wrapped = new UncheckedIOException(new IOException("disk"));
        Throwable fatal = new StackOverflowError();
        System.out.println(wrapped instanceof RuntimeException);
        System.out.println(fatal instanceof Exception);
    }
}` },
        output: R`
missing file: does-not-exist.yaml
unchecked: ClassCastException
true
false`,
        works: `<p><code>Files.readString</code> throws <code>NoSuchFileException</code>, a subclass of <code>IOException</code>, so the first matching catch clause handles it. The cast fails at run time with an unchecked <code>ClassCastException</code>, which needed no <code>throws</code> declaration. <code>UncheckedIOException</code> is the standard way to carry an <code>IOException</code> through code that cannot throw checked exceptions, such as a lambda.</p>`,
        steps: [
          "javac tracks which checked exceptions each statement can throw (from the <code>throws</code> clauses of the methods it calls) and reports an error unless each is caught or declared. This check exists only in the compiler; the JVM does not care.",
          "For each <code>try</code>, javac writes entries into the method's <b>exception table</b>: a range of bytecode, a handler address and the exception class to match.",
          "<code>athrow</code> (or an implicit throw such as a failed <code>checkcast</code>) makes the JVM search the current method's exception table, in order, for a range that contains the current instruction and a class the exception is an instance of.",
          "If no entry matches, the frame is popped and the search repeats in the caller. A multi-catch is simply two table entries that point to the same handler.",
        ],
        breaks: { t: "Ignoring a checked exception", lang: "java", code: R`
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    static String readConfig(Path path) throws IOException {
        return Files.readString(path);
    }

    public static void main(String[] args) {
        String config = readConfig(Path.of("app.yaml"));
        System.out.println(config);
    }
}`, error: R`
Main.java:11: error: unreported exception IOException; must be caught or declared to be thrown`,
          why: `<p><code>readConfig</code> declares <code>throws IOException</code>, so in step 1 the compiler sees that the call can throw a checked exception, and <code>main</code> neither catches nor declares it. The program never runs. This is the point of checked exceptions: the possibility of failure is part of the method's signature.</p>`,
          fix: R`
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;

public class Main {
    static String readConfig(Path path) {
        try {
            return Files.readString(path);
        } catch (NoSuchFileException e) {
            return "defaults: {}";                  // a real fallback
        } catch (IOException e) {
            throw new UncheckedIOException(e);      // or rethrow as unchecked, keeping the cause
        }
    }

    public static void main(String[] args) {
        System.out.println(readConfig(Path.of("app.yaml")));
    }
}` } },

      { t: "try, catch and finally: execution order",
        body: `<p>A <code>finally</code> block runs whenever control leaves the <code>try</code> (normally, through <code>return</code>, <code>break</code>, or because of an exception), which makes it the classic place for cleanup. When a <code>try</code> block returns a value, the value is computed and saved <i>before</i> the finally block runs, so changing a variable in finally does not change what is returned. The exceptions are a <code>System.exit</code>, a JVM crash, or a thread that never leaves the try.</p>`,
        code: { title: "Example", java: R`
public class Main {
    static int attempt(StringBuilder log) {
        try {
            log.append("try ");
            return 1;                        // 1 is saved, then finally runs
        } finally {
            log.append("finally ");
        }
    }

    static String parse(String raw) {
        try {
            return "parsed " + Integer.parseInt(raw);
        } catch (NumberFormatException e) {
            return "bad input: " + e.getMessage();
        } finally {
            System.out.println("cleanup for " + raw);
        }
    }

    public static void main(String[] args) {
        StringBuilder log = new StringBuilder();
        int r = attempt(log);
        System.out.println(log + "-> returned " + r);
        System.out.println(parse("42"));
        System.out.println(parse("4x2"));
    }
}` },
        output: R`
try finally -> returned 1
cleanup for 42
parsed 42
cleanup for 4x2
bad input: For input string: "4x2"`,
        works: `<p>In <code>parse</code>, the result string is built first, then the finally block prints, then the method returns that saved result, which is why "cleanup" appears before "parsed 42". For bad input, the exception jumps to the catch block, which builds its own return value, and finally still runs before the method returns.</p>`,
        steps: [
          "javac does not emit a subroutine for finally: it <b>copies</b> the finally code onto every exit path (after the try, after each catch, and into a catch-all handler for other exceptions).",
          "For <code>return expr;</code> inside try, javac evaluates <code>expr</code>, stores it in a hidden local variable, runs the copied finally code, then loads the hidden local and returns it.",
          "The catch-all handler stores the in-flight exception in a hidden local, runs the finally code, then rethrows it with <code>athrow</code>.",
          "If the finally code itself returns or throws, that new exit replaces whatever was in flight, because the hidden local is simply never used.",
        ],
        breaks: { t: "Returning from finally swallows the exception", lang: "java", code: R`
public class Main {
    static int loadShards() {
        try {
            throw new IllegalStateException("shard 3 missing");
        } finally {
            return 0;          // replaces the in-flight exception
        }
    }

    public static void main(String[] args) {
        System.out.println("shards loaded: " + loadShards());
    }
}`, error: R`
shards loaded: 0`,
          why: `<p>The exception is stored in the hidden local by the catch-all handler (step 3), but the finally code returns before the rethrow (step 4), so the exception simply disappears. The caller believes zero shards loaded successfully. javac only warns about this with <code>-Xlint:finally</code>.</p>`,
          fix: R`
public class Main {
    static int loadShards() {
        try {
            throw new IllegalStateException("shard 3 missing");
        } finally {
            System.out.println("releasing shard locks");   // cleanup only: no return, no throw
        }
    }

    public static void main(String[] args) {
        try {
            loadShards();
        } catch (IllegalStateException e) {
            System.out.println("failed: " + e.getMessage());
        }
    }
}` } },

      { t: "try-with-resources and suppressed exceptions",
        body: `<p>Anything that implements <code>AutoCloseable</code> (files, sockets, JDBC connections, HTTP responses, executors since Java 19) can be declared in a <code>try (...)</code> header. Java closes each resource automatically when the block exits, in the <b>reverse</b> order of declaration, whether the block completes normally or throws. If the body throws and a <code>close</code> also throws, the close exception does not replace the original: it is attached to it as a <b>suppressed</b> exception, available through <code>getSuppressed()</code> and printed in stack traces.</p>`,
        syntax: R`
try (var in = Files.newBufferedReader(path);
     var out = Files.newBufferedWriter(target)) {     // closed as out, then in
    ...
}
try (existingResource) { ... }                         // Java 9: an effectively final variable`, lang: "java",
        code: { title: "Example", java: R`
public class Main {
    static final class Resource implements AutoCloseable {
        private final String name;
        private final boolean failOnClose;

        Resource(String name, boolean failOnClose) {
            this.name = name;
            this.failOnClose = failOnClose;
            System.out.println("open " + name);
        }

        @Override public void close() {
            System.out.println("close " + name);
            if (failOnClose) throw new IllegalStateException("close failed: " + name);
        }
    }

    public static void main(String[] args) {
        try (var db = new Resource("db", false); var file = new Resource("file", true)) {
            System.out.println("working");
            throw new RuntimeException("query failed");
        } catch (RuntimeException e) {
            System.out.println("caught: " + e.getMessage());
            for (Throwable s : e.getSuppressed()) System.out.println("  suppressed: " + s.getMessage());
        }
    }
}` },
        output: R`
open db
open file
working
close file
close db
caught: query failed
  suppressed: close failed: file`,
        works: `<p>Both resources are closed before the catch block runs, last opened first closed. The primary exception, "query failed", is what the catch sees; the exception from closing <code>file</code> is preserved on it as a suppressed exception instead of being lost or hiding the real problem.</p>`,
        steps: [
          "javac expands the header into nested blocks: each resource gets its own try whose cleanup calls <code>close()</code> if the resource is not null.",
          "If the body throws <code>T</code>, the generated code calls <code>close()</code> inside its own try; if close throws <code>C</code>, it calls <code>T.addSuppressed(C)</code> and rethrows <code>T</code>.",
          "If the body completes normally and close throws, that close exception becomes the primary exception.",
          "The inner resource (<code>file</code>) is closed first because its generated try is nested inside the one for <code>db</code>.",
        ],
        breaks: { t: "Closing in finally hides the real error", lang: "java", code: R`
public class Main {
    static final class Resource implements AutoCloseable {
        private final String name;
        Resource(String name) { this.name = name; System.out.println("open " + name); }
        @Override public void close() {
            System.out.println("close " + name);
            throw new IllegalStateException("close failed: " + name);
        }
    }

    public static void main(String[] args) {
        try {
            Resource file = new Resource("file");
            try {
                throw new RuntimeException("query failed");
            } finally {
                file.close();          // throws, replacing "query failed"
            }
        } catch (RuntimeException e) {
            System.out.println("caught: " + e.getMessage() + ", suppressed: " + e.getSuppressed().length);
        }
    }
}`, error: R`
open file
close file
caught: close failed: file, suppressed: 0`,
          why: `<p>A plain finally block is just another exit (step 4 of the previous concept): when <code>close()</code> throws inside it, the new exception replaces the one in flight. The log shows a harmless-looking close failure and the real cause, the failed query, is gone. try-with-resources exists precisely to generate the <code>addSuppressed</code> logic from step 2.</p>`,
          fix: R`
public class Main {
    static final class Resource implements AutoCloseable {
        private final String name;
        Resource(String name) { this.name = name; System.out.println("open " + name); }
        @Override public void close() {
            System.out.println("close " + name);
            throw new IllegalStateException("close failed: " + name);
        }
    }

    public static void main(String[] args) {
        try (Resource file = new Resource("file")) {
            throw new RuntimeException("query failed");
        } catch (RuntimeException e) {
            System.out.println("caught: " + e.getMessage() + ", suppressed: " + e.getSuppressed()[0].getMessage());
        }
    }
}` } },

      { t: "Custom exceptions and exception chaining",
        body: `<p>Define your own exception types when callers need to react differently to different failures, or when an exception should carry structured data (which model failed, whether a retry makes sense, how long to wait). Extend <code>RuntimeException</code> for most application errors, and always provide a constructor that accepts a <b>cause</b>. When you catch a low-level exception and throw a higher-level one (<b>exception translation</b>, for example turning an HTTP client's <code>IOException</code> into a <code>RateLimitedException</code>), pass the original as the cause. Stack traces then show both, joined by <code>Caused by:</code>, so the root cause survives every layer.</p>`,
        code: { title: "Example", java: R`
import java.io.IOException;

public class Main {
    static class ModelException extends RuntimeException {
        private final String model;
        private final boolean retryable;

        ModelException(String message, String model, boolean retryable, Throwable cause) {
            super(message, cause);
            this.model = model;
            this.retryable = retryable;
        }
        String model() { return model; }
        boolean retryable() { return retryable; }
    }

    static final class RateLimitedException extends ModelException {
        final int retryAfterSeconds;
        RateLimitedException(String model, int retryAfterSeconds, Throwable cause) {
            super("rate limited by provider", model, true, cause);
            this.retryAfterSeconds = retryAfterSeconds;
        }
    }

    static String callProvider(String model) {
        try {
            throw new IOException("HTTP 429 Too Many Requests");     // what the HTTP layer reports
        } catch (IOException e) {
            throw new RateLimitedException(model, 30, e);            // translate, keep the cause
        }
    }

    public static void main(String[] args) {
        try {
            callProvider("small-chat");
        } catch (ModelException e) {
            System.out.println(e.getClass().getSimpleName() + ": " + e.getMessage()
                    + " [model=" + e.model() + ", retryable=" + e.retryable() + "]");
            System.out.println("root cause: " + e.getCause());
            if (e instanceof RateLimitedException r) System.out.println("retry after " + r.retryAfterSeconds + " s");
        }
    }
}` },
        output: R`
RateLimitedException: rate limited by provider [model=small-chat, retryable=true]
root cause: java.io.IOException: HTTP 429 Too Many Requests
retry after 30 s`,
        works: `<p>The caller catches the general <code>ModelException</code> and can read structured fields instead of parsing message strings. The original <code>IOException</code> is still reachable through <code>getCause()</code>, so logs and debuggers can see exactly what the HTTP layer reported.</p>`,
        steps: [
          "<code>new RateLimitedException(...)</code> runs <code>Throwable</code>'s constructor, which calls <code>fillInStackTrace()</code>: the JVM walks the current thread's frames and records them in the exception.",
          "<code>super(message, cause)</code> stores the cause reference. Nothing is copied; the cause keeps its own stack trace from when it was created.",
          "<code>printStackTrace</code> (or a logging framework) prints this exception's frames, then \"Caused by:\" and the cause's frames, eliding frames the two share (\"... 3 more\").",
          "The cost of an exception is mostly in step 1, proportional to stack depth. That is why exceptions should signal exceptional conditions, not drive ordinary control flow.",
        ],
        breaks: { t: "Translating without the cause", lang: "java", code: R`
import java.io.IOException;

public class Main {
    static String callProvider() {
        try {
            throw new IOException("TLS handshake failed: certificate expired");
        } catch (IOException e) {
            throw new IllegalStateException("provider call failed");   // the cause is dropped
        }
    }

    public static void main(String[] args) {
        try {
            callProvider();
        } catch (IllegalStateException e) {
            System.out.println(e.getMessage() + " / cause: " + e.getCause());
        }
    }
}`, error: R`
provider call failed / cause: null`,
          why: `<p>The new exception was constructed without a cause (step 2), so the only evidence of the expired certificate is gone. An on-call engineer sees "provider call failed" with a stack trace pointing at the catch block and has to reproduce the problem to learn what happened.</p>`,
          fix: R`
import java.io.IOException;

public class Main {
    static String callProvider() {
        try {
            throw new IOException("TLS handshake failed: certificate expired");
        } catch (IOException e) {
            throw new IllegalStateException("provider call failed", e);   // keep the cause
        }
    }

    public static void main(String[] args) {
        try {
            callProvider();
        } catch (IllegalStateException e) {
            System.out.println(e.getMessage() + " / cause: " + e.getCause().getMessage());
        }
    }
}` },
        fact: "HotSpot has an optimisation called <code>OmitStackTraceInFastThrow</code>, on by default: when compiled code throws the same implicit exception (such as a <code>NullPointerException</code>) from the same place very many times, it may start throwing a preallocated exception with no stack trace and no message. If production logs show a bare <code>java.lang.NullPointerException</code> with no trace, look for the first occurrence earlier in the log, or run with <code>-XX:-OmitStackTraceInFastThrow</code>. Chapter 10 reproduces it." },

      { t: "Designing exceptions for a service",
        body: `<p>A few rules keep error handling in a backend service predictable. <b>Validate early</b> and throw <code>IllegalArgumentException</code> or a domain exception with a clear message. <b>Translate at boundaries</b>: the HTTP layer turns domain errors into status codes in one place (Spring's <code>@ControllerAdvice</code> does exactly this), and the client layer turns transport errors into domain errors. Distinguish <b>retryable</b> failures (timeouts, 429, 503) from permanent ones (400, 404). Never catch <code>Exception</code> just to log and continue, and never swallow <code>InterruptedException</code>: it is how a thread is asked to stop, so either propagate it or restore the interrupt flag.</p>`,
        code: { title: "Example", java: R`
public class Main {
    sealed interface ApiError permits NotFound, Invalid, Upstream {}
    record NotFound(String id) implements ApiError {}
    record Invalid(String field, String reason) implements ApiError {}
    record Upstream(String service, boolean retryable) implements ApiError {}

    static final class ApiException extends RuntimeException {
        final ApiError error;
        ApiException(ApiError error) {
            super(error.toString(), null, false, false);   // expected errors: skip the stack trace
            this.error = error;
        }
    }

    static int status(ApiError e) {                         // one place maps errors to HTTP codes
        return switch (e) {
            case NotFound n -> 404;
            case Invalid i -> 400;
            case Upstream u when u.retryable() -> 503;
            case Upstream u -> 502;
        };
    }

    static String handle(String docId) {
        try {
            if (docId.isBlank()) throw new ApiException(new Invalid("docId", "must not be blank"));
            if (!docId.startsWith("doc-")) throw new ApiException(new NotFound(docId));
            if (docId.equals("doc-slow")) throw new ApiException(new Upstream("vector-db", true));
            return "200 " + docId;
        } catch (ApiException e) {
            return status(e.error) + " " + e.error;
        }
    }

    public static void main(String[] args) {
        for (String id : new String[]{"doc-1", "", "x9", "doc-slow"}) System.out.println(handle(id));
    }
}` },
        output: R`
200 doc-1
400 Invalid[field=docId, reason=must not be blank]
404 NotFound[id=x9]
503 Upstream[service=vector-db, retryable=true]`,
        works: `<p>The error is data (a sealed set of records), so the mapping to HTTP status is an exhaustive switch the compiler checks. The exception is just the vehicle that carries the error up the stack. Because these are expected, frequent outcomes, the exception is created with stack-trace capture disabled (the protected four-argument <code>RuntimeException</code> constructor), which removes most of its cost.</p>`,
        steps: [
          "Validation throws an <code>ApiException</code> as soon as a rule fails, so later code can assume valid input.",
          "<code>super(message, null, false, false)</code> disables suppression and stack-trace capture, so constructing the exception skips the stack walk.",
          "The catch at the service boundary extracts the <code>ApiError</code> and the switch maps it to a status code; a new error type would not compile until it is mapped.",
          "Retryable upstream failures become 503, which tells well-behaved clients they may retry with backoff; permanent ones become 4xx.",
        ],
        breaks: { t: "Swallowing InterruptedException", lang: "java", code: R`
public class Main {
    static void waitForBatch() {
        try {
            Thread.sleep(1_000);
        } catch (InterruptedException e) {
            // ignored: "this can't happen here"
        }
    }

    public static void main(String[] args) {
        Thread.currentThread().interrupt();     // for example, the executor is shutting down
        waitForBatch();
        System.out.println("still interrupted? " + Thread.currentThread().isInterrupted());
    }
}`, error: R`
still interrupted? false`,
          why: `<p>Interruption is a flag on the thread. <code>Thread.sleep</code> sees the flag set, <b>clears it</b> and throws <code>InterruptedException</code>. The empty catch block discards the only record of the request, so code further up (a worker loop checking <code>isInterrupted()</code>, an executor trying to shut down) never learns that it should stop. Services that ignore this hang on shutdown.</p>`,
          fix: R`
public class Main {
    static void waitForBatch() {
        try {
            Thread.sleep(1_000);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();     // restore the flag for callers
        }
    }

    public static void main(String[] args) {
        Thread.currentThread().interrupt();
        waitForBatch();
        System.out.println("still interrupted? " + Thread.currentThread().isInterrupted());
    }
}` } },
    ],
    scenario: `<p>A document-ingestion service calls an embedding API, a vector database and object storage. Early on, every client method caught <code>Exception</code>, logged "call failed" and returned null; callers then failed later with <code>NullPointerException</code>s that pointed nowhere useful. The team introduced a small exception hierarchy (<code>UpstreamException</code> with <code>service</code>, <code>retryable</code> and <code>retryAfter</code> fields, always chained to the transport exception), moved all HTTP status mapping into one <code>@ControllerAdvice</code>, used try-with-resources for every stream and connection, and fixed a worker loop that swallowed <code>InterruptedException</code>, which had made every deployment wait for the 30-second kill timeout.</p>`,
    pitfalls: [
      "Catching <code>Exception</code> or <code>Throwable</code> broadly and continuing as if nothing happened.",
      "Throwing a new exception without passing the original as its cause.",
      "Returning or throwing from a finally block, which silently discards the exception in flight.",
      "Closing resources manually in finally instead of using try-with-resources, losing the original error when close fails.",
      "Swallowing <code>InterruptedException</code> instead of restoring the interrupt flag or propagating it.",
      "Using exceptions for ordinary control flow in hot paths, paying for a stack walk each time.",
      "Ordering catch clauses from general to specific (the compiler rejects a catch that can never be reached).",
    ],
    why: [
      ["Why does Java have checked exceptions at all?", "To make recoverable failure part of a method's contract: the compiler forces callers to decide what to do about an IOException. The cost is verbosity and friction with lambdas, which is why many modern APIs prefer unchecked exceptions and why UncheckedIOException exists."],
      ["Why does try-with-resources add close failures as suppressed exceptions?", "The body's exception is usually the real problem and the close failure a consequence. Replacing it would hide the root cause; dropping the close failure would hide a second problem. Attaching it as suppressed keeps both, with the right one in front."],
      ["Why restore the interrupt flag after catching InterruptedException?", "Interruption is a cooperative cancellation request stored as a flag that blocking methods clear when they throw. If the catch block neither rethrows nor sets the flag again, every caller above loses the request and the thread keeps running."],
    ],
    recall: [
      ["Which exceptions are unchecked?", "RuntimeException, Error and their subclasses."],
      ["In what order does try-with-resources close resources?", "Reverse order of declaration."],
      ["Where does a close() exception go when the body already threw?", "It is added to the body's exception with addSuppressed."],
      ["What happens to the return value if finally modifies the returned variable?", "Nothing: the value was saved before finally ran."],
      ["What does exception chaining mean?", "Passing the original exception as the cause of the new one, so stack traces show Caused by:."],
      ["What does Thread.sleep do when the thread is already interrupted?", "Clears the flag and throws InterruptedException immediately."],
    ],
    quiz: [
      { q: "What does this print?", lang: "java", code: R`
public class Main {
    static int f() {
        int x = 1;
        try { return x; } finally { x = 2; }
    }
    public static void main(String[] args) {
        System.out.println(f());
    }
}`, choices: ["1", "2", "It does not compile", "It throws an exception"], answer: 0, explain: "The return value is evaluated and saved before the finally block runs; assigning x afterwards does not change the saved value." },
      { q: "Which of these is a checked exception?", choices: ["IllegalArgumentException", "NullPointerException", "IOException", "ArithmeticException"], answer: 2, explain: "IOException extends Exception but not RuntimeException, so callers must catch or declare it. The others are RuntimeExceptions." },
      { q: "Two resources are declared as try (var a = open(); var b = open()). In which order are they closed?", choices: ["a then b", "b then a", "In parallel", "Only the one that threw is closed"], answer: 1, explain: "Resources are closed in reverse order of declaration, like a stack, because b may depend on a." },
      { q: "What does this print?", lang: "java", code: R`
try {
    try {
        throw new IllegalStateException("A");
    } finally {
        throw new RuntimeException("B");
    }
} catch (RuntimeException e) {
    System.out.println(e.getMessage() + " " + e.getSuppressed().length);
}`, choices: ["A 0", "B 0", "B 1", "A 1"], answer: 1, explain: "An exception thrown from a plain finally block replaces the one in flight; nothing records A as suppressed. Only try-with-resources adds suppressed exceptions automatically." },
    ],
  },

  /* ------------------------------------------------------------------ 8 */
  {
    id: "functional", title: "Functional Java: lambdas, method references, streams and Optional",
    lead: "Write data-processing code as pipelines: lambdas and what they capture, the standard functional interfaces, method references, lazy streams, collectors and groupingBy, Optional used well, and when parallel streams help or hurt.",
    body: `<p>Java 8 (2014) added <b>lambda expressions</b> and the <b>Streams API</b>, and they changed how most Java code is written. A lambda is a compact implementation of a <b>functional interface</b>, an interface with exactly one abstract method (<code>Comparator</code>, <code>Runnable</code>, <code>Function</code>). A stream is a pipeline of operations over a sequence of elements: a <b>source</b> (a collection, a range, a file's lines), zero or more <b>intermediate</b> operations (<code>filter</code>, <code>map</code>, <code>sorted</code>) and one <b>terminal</b> operation (<code>toList</code>, <code>collect</code>, <code>count</code>) that produces a result. Streams do not store data and do not modify their source.</p>`,
    sections: [
      { t: "Lambdas and effectively final captures",
        body: `<p>A lambda has parameters, an arrow and a body: <code>(a, b) -&gt; a.length() - b.length()</code>. Its type comes from the context: the same lambda can be a <code>Comparator&lt;String&gt;</code> or a <code>BiFunction&lt;String, String, Integer&gt;</code> depending on where it is used. A lambda can use local variables from the enclosing method only if they are <b>effectively final</b> (never reassigned after initialisation), because it captures a <i>copy</i> of their value, not the variable itself. It can freely read and modify fields, and <code>this</code> inside a lambda means the enclosing object (unlike in an anonymous class).</p>`,
        code: { title: "Example", java: R`
import java.util.ArrayList;
import java.util.List;
import java.util.function.Predicate;

public class Main {
    public static void main(String[] args) {
        List<String> models = new ArrayList<>(List.of("llama-70b", "bert", "gpt-small", "t5"));

        models.sort((a, b) -> Integer.compare(a.length(), b.length()));   // a Comparator
        System.out.println(models);

        int maxLen = 5;                                                     // effectively final
        Predicate<String> isShort = name -> name.length() <= maxLen;       // captures a copy of maxLen
        System.out.println(models.stream().filter(isShort).toList());

        List<Runnable> tasks = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            int id = i;                                                     // a new variable each iteration
            tasks.add(() -> System.out.print("task" + id + " "));
        }
        tasks.forEach(Runnable::run);
        System.out.println();
    }
}` },
        output: R`
[t5, bert, llama-70b, gpt-small]
[t5, bert]
task0 task1 task2`,
        works: `<p>The sort is stable, so the two nine-character names keep their original order. The predicate captured the value 5 when it was created. In the loop, <code>i</code> itself is reassigned on every iteration and could not be captured, but <code>id</code> is a fresh, never-reassigned variable in each iteration, so each lambda captures its own value.</p>`,
        steps: [
          "javac compiles each lambda body into a private synthetic method (for example <code>lambda$main$0(int, String)</code>), with captured variables as extra leading parameters.",
          "At the place where the lambda appears, javac emits an <code>invokedynamic</code> instruction whose bootstrap method is <code>LambdaMetafactory.metafactory</code>.",
          "The first time that instruction runs, the metafactory generates a small hidden class implementing the functional interface; its method calls the synthetic method.",
          "Each evaluation creates an instance of that class holding the captured values in final fields, which is why the captured locals must not change: there would be two copies that disagree. A non-capturing lambda is usually a single cached instance.",
        ],
        breaks: { t: "Modifying a captured local variable", lang: "java", code: R`
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> tokenCounts = List.of(120, 80, 300);
        int total = 0;
        tokenCounts.forEach(n -> total += n);
        System.out.println(total);
    }
}`, error: R`
Main.java:7: error: local variables referenced from a lambda expression must be final or effectively final`,
          why: `<p><code>total</code> lives in <code>main</code>'s stack frame, while the lambda object only holds a copy made at creation time (step 4). Allowing <code>total += n</code> would update the copy, not the variable, and the lambda could even outlive the frame, for example if it ran on another thread. The compiler forbids it instead of producing surprising results.</p>`,
          fix: R`
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> tokenCounts = List.of(120, 80, 300);
        int total = tokenCounts.stream().mapToInt(Integer::intValue).sum();   // compute a result instead
        System.out.println(total);
    }
}` },
        fact: "Lambdas are not syntactic sugar for anonymous inner classes. An anonymous class produces a <code>Main$1.class</code> file at compile time; a lambda produces no class file at all. The class is generated at run time by <code>LambdaMetafactory</code>, which leaves the JVM free to change the strategy in future releases without recompiling your code." },

      { t: "Functional interfaces and method references",
        body: `<p><code>java.util.function</code> defines the standard shapes so APIs can share them: <code>Function&lt;T, R&gt;</code> (T to R), <code>BiFunction&lt;T, U, R&gt;</code>, <code>Predicate&lt;T&gt;</code> (T to boolean), <code>Supplier&lt;T&gt;</code> (nothing to T), <code>Consumer&lt;T&gt;</code> (T to nothing), <code>UnaryOperator&lt;T&gt;</code> and <code>BinaryOperator&lt;T&gt;</code>, plus primitive versions such as <code>IntFunction</code> and <code>ToIntFunction</code> that avoid boxing. Many have combinators: <code>andThen</code>, <code>compose</code>, <code>and</code>, <code>or</code>, <code>negate</code>. A <b>method reference</b> is a lambda that only calls an existing method, written with <code>::</code>. There are four kinds: static (<code>Doc::parse</code>), bound instance (<code>prefix::concat</code>, the receiver is fixed), unbound instance (<code>String::strip</code>, the receiver is the first argument) and constructor (<code>Doc::new</code>).</p>`,
        code: { title: "Example", java: R`
import java.util.List;
import java.util.function.*;

public class Main {
    record Doc(String id, String text) {
        static Doc parse(String line) {
            String[] parts = line.split("\\|", 2);
            return new Doc(parts[0], parts[1]);
        }
    }

    public static void main(String[] args) {
        Function<String, String> trim = String::strip;              // unbound: s -> s.strip()
        Function<String, String> lower = String::toLowerCase;
        Function<String, String> normalise = trim.andThen(lower);   // composition
        System.out.println("[" + normalise.apply("  Hello JVM  ") + "]");

        Function<String, Doc> parser = Doc::parse;                   // static
        Predicate<Doc> nonBlank = d -> !d.text().isBlank();
        Predicate<Doc> keep = nonBlank.and(d -> d.id().startsWith("d"));
        String prefix = "doc:";
        Function<String, String> tag = prefix::concat;               // bound: s -> prefix.concat(s)
        BiFunction<String, String, Doc> make = Doc::new;             // constructor
        Supplier<List<Doc>> none = List::of;
        UnaryOperator<String> shout = s -> s + "!";

        for (String line : List.of("d1|Java is fast", "d2| ", "x3|other")) {
            Doc d = parser.apply(line);
            System.out.println(d.id() + " keep=" + keep.test(d) + " " + tag.apply(d.id()));
        }
        System.out.println(make.apply("d9", "built") + " " + none.get().size() + " " + shout.apply("done"));
    }
}` },
        output: R`
[hello jvm]
d1 keep=true doc:d1
d2 keep=false doc:d2
x3 keep=false doc:x3
Doc[id=d9, text=built] 0 done!`,
        works: `<p>Each method reference is converted to the functional interface its target type demands. <code>String::strip</code> fits <code>Function&lt;String, String&gt;</code> because the function's single argument becomes the receiver. <code>prefix::concat</code> evaluates <code>prefix</code> once, when the reference is created, and fixes it as the receiver. <code>Doc::new</code> picks the record's two-argument constructor because <code>BiFunction</code> supplies two arguments.</p>`,
        steps: [
          "The compiler finds the target functional interface from the assignment or parameter type and reads its single abstract method's signature.",
          "For a method reference it searches for a method compatible with that signature: for <code>Type::instanceMethod</code> it tries treating the first parameter as the receiver.",
          "Like a lambda, the reference compiles to <code>invokedynamic</code> with <code>LambdaMetafactory</code>; a bound reference captures its receiver as a field.",
          "<code>andThen</code> is a default method on <code>Function</code> that returns a new lambda calling <code>this.apply</code> then <code>after.apply</code>.",
        ],
        breaks: { t: "A lambda that throws a checked exception", lang: "java", code: R`
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Path> files = List.of(Path.of("a.txt"));
        List<String> contents = files.stream().map(p -> Files.readString(p)).toList();
        System.out.println(contents);
    }
}`, error: R`
Main.java:8: error: unreported exception IOException; must be caught or declared to be thrown`,
          why: `<p><code>map</code> takes a <code>Function</code>, and <code>Function.apply</code> declares no checked exceptions. The lambda's body becomes the implementation of <code>apply</code> (step 3), so a checked <code>IOException</code> inside it must be handled inside it. Declaring <code>throws IOException</code> on <code>main</code> does not help, because the lambda body is a different method.</p>`,
          fix: R`
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

public class Main {
    static String read(Path p) {
        try {
            return Files.readString(p);
        } catch (IOException e) {
            throw new UncheckedIOException(e);     // unchecked: allowed inside Function.apply
        }
    }

    public static void main(String[] args) throws IOException {
        Path file = Files.createTempFile("atlas", ".txt");
        Files.writeString(file, "hello");
        List<String> contents = List.of(file).stream().map(Main::read).toList();
        System.out.println(contents);
    }
}` } },

      { t: "Streams are lazy pipelines",
        body: `<p>Intermediate operations do no work: they only describe a pipeline. Work starts when a terminal operation runs, and elements then flow through the pipeline <b>one at a time</b>, each passing through every stage before the next element starts (vertical, not horizontal, processing). Short-circuiting operations such as <code>findFirst</code>, <code>anyMatch</code> and <code>limit</code> stop pulling elements as soon as they have an answer, which is why a stream over an infinite source can still finish. A stream can be consumed only once.</p>`,
        diagram: D.flow([{ t: "source", s: "list, range, lines" }, { t: "filter", s: "lazy", c: "acc" }, { t: "map", s: "lazy", c: "acc" }, { t: "findFirst", s: "terminal: pulls", c: "vio" }, { t: "result" }]),
        caption: "Nothing moves until the terminal operation pulls; each element travels the whole pipeline before the next.",
        code: { title: "Example", java: R`
import java.util.List;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        List<String> docs = List.of("beta", "pi", "gamma", "delta");
        Stream<String> pipeline = docs.stream()
                .filter(d -> { System.out.println("filter " + d); return d.length() > 4; })
                .map(d -> { System.out.println("map    " + d); return d.toUpperCase(); });
        System.out.println("pipeline built, nothing ran yet");

        String first = pipeline.findFirst().orElse("none");    // the terminal operation starts the work
        System.out.println("result " + first);

        long n = Stream.iterate(1, x -> x * 2).limit(10).count();   // an infinite source made finite
        System.out.println("count " + n);
    }
}` },
        output: R`
pipeline built, nothing ran yet
filter beta
filter pi
filter gamma
map    gamma
result GAMMA
count 10`,
        works: `<p>No lambda ran while the pipeline was being built. <code>findFirst</code> pulled "beta" and "pi", which the filter rejected, then "gamma", which passed the filter and was mapped, and at that point the answer was known, so "delta" was never even read.</p>`,
        steps: [
          "<code>docs.stream()</code> creates a head stage wrapping the list's <code>Spliterator</code>; <code>filter</code> and <code>map</code> each append a stage object that records its lambda. Nothing is iterated.",
          "The terminal <code>findFirst</code> marks the pipeline as consumed and builds a chain of <code>Sink</code>s from the last stage back to the first: filter's sink forwards to map's sink, which forwards to the terminal's sink.",
          "The source spliterator pushes elements into the first sink one at a time with <code>tryAdvance</code>.",
          "The terminal sink records the first value and reports <code>cancellationRequested() == true</code>, so the loop pulling from the source stops.",
        ],
        breaks: { t: "Reusing a stream", lang: "java", code: R`
import java.util.List;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        Stream<String> models = List.of("bert", "gpt-small", "t5").stream();
        System.out.println(models.count());
        System.out.println(models.filter(m -> m.length() > 2).toList());
    }
}`, error: R`
Exception in thread "main" java.lang.IllegalStateException: stream has already been operated upon or closed`,
          why: `<p>The first terminal operation marked the pipeline as consumed (step 2) and drained its source. A stream is a one-shot traversal, not a collection, so the second terminal operation is rejected rather than silently returning nothing.</p>`,
          fix: R`
import java.util.List;
import java.util.function.Supplier;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        List<String> source = List.of("bert", "gpt-small", "t5");
        Supplier<Stream<String>> models = source::stream;     // a fresh stream each time
        System.out.println(models.get().count());
        System.out.println(models.get().filter(m -> m.length() > 2).toList());
    }
}` } },

      { t: "Collectors: groupingBy, partitioningBy, toMap and joining",
        body: `<p><code>collect</code> is the general terminal operation that folds a stream into a container. The <code>Collectors</code> class provides the common ones: <code>toList</code>, <code>toSet</code>, <code>toMap</code>, <code>joining</code>, <code>counting</code>, <code>summingInt</code>, <code>averagingDouble</code>, and the two most useful for analytics: <code>groupingBy</code> (like SQL <code>GROUP BY</code>, producing a map from key to a downstream result) and <code>partitioningBy</code> (a map with exactly the keys <code>true</code> and <code>false</code>). Downstream collectors compose: <code>groupingBy(lang, summingInt(tokens))</code> is "total tokens per language".</p>`,
        code: { title: "Example", java: R`
import java.util.*;
import java.util.stream.*;

public class Main {
    record Chunk(String source, String lang, int tokens) {}

    public static void main(String[] args) {
        List<Chunk> chunks = List.of(
                new Chunk("wiki", "en", 120), new Chunk("wiki", "de", 80),
                new Chunk("docs", "en", 300), new Chunk("docs", "en", 100),
                new Chunk("forum", "fr", 50));

        Map<String, Long> countBySource = chunks.stream()
                .collect(Collectors.groupingBy(Chunk::source, TreeMap::new, Collectors.counting()));
        System.out.println(countBySource);

        Map<String, Integer> tokensByLang = chunks.stream()
                .collect(Collectors.groupingBy(Chunk::lang, TreeMap::new, Collectors.summingInt(Chunk::tokens)));
        System.out.println(tokensByLang);

        Map<Boolean, List<Integer>> bigOrSmall = chunks.stream()
                .collect(Collectors.partitioningBy(c -> c.tokens() >= 100,
                        Collectors.mapping(Chunk::tokens, Collectors.toList())));
        System.out.println(bigOrSmall);

        IntSummaryStatistics stats = chunks.stream().mapToInt(Chunk::tokens).summaryStatistics();
        System.out.println(stats.getMin() + " " + stats.getMax() + " " + stats.getAverage());

        System.out.println(chunks.stream().map(Chunk::source).distinct().sorted()
                .collect(Collectors.joining(", ", "[", "]")));
    }
}` },
        output: R`
{docs=2, forum=1, wiki=2}
{de=80, en=520, fr=50}
{false=[80, 50], true=[120, 300, 100]}
50 300 130.0
[docs, forum, wiki]`,
        works: `<p><code>groupingBy</code> computes a key for each element and feeds the element into a separate downstream collector per key. Passing <code>TreeMap::new</code> as the map factory makes the output sorted and therefore stable; the default is a <code>HashMap</code> with no guaranteed order. <code>mapToInt</code> switches to an <code>IntStream</code>, avoiding boxing, and <code>summaryStatistics</code> computes count, min, max, sum and average in one pass.</p>`,
        steps: [
          "A <code>Collector</code> is four functions: a <b>supplier</b> that creates a mutable container, an <b>accumulator</b> that adds one element, a <b>combiner</b> that merges two containers (for parallel streams) and an optional <b>finisher</b>.",
          "<code>groupingBy</code>'s accumulator computes the key, then <code>computeIfAbsent</code> creates the downstream container for that key and calls the downstream accumulator.",
          "At the end, the finisher applies each downstream finisher (for <code>counting</code>, turning a counter into a <code>Long</code>).",
          "<code>partitioningBy</code> always produces both keys, even if one partition is empty, which <code>groupingBy</code> on a boolean would not.",
        ],
        breaks: { t: "toMap with duplicate keys", lang: "java", code: R`
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        Map<String, String> byFamily = Stream.of("gpt-a", "gpt-b", "bert-base")
                .collect(Collectors.toMap(m -> m.substring(0, m.indexOf('-')), m -> m));
        System.out.println(byFamily);
    }
}`, error: R`
Exception in thread "main" java.lang.IllegalStateException: Duplicate key gpt (attempted merging values gpt-a and gpt-b)`,
          why: `<p>The two-argument <code>toMap</code> uses an accumulator that refuses to overwrite: when a key is already present it throws, because silently keeping either value would lose data. Two models share the key "gpt", so the second insert fails.</p>`,
          fix: R`
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) {
        Map<String, String> byFamily = Stream.of("gpt-a", "gpt-b", "bert-base")
                .collect(Collectors.toMap(m -> m.substring(0, m.indexOf('-')), m -> m,
                        (first, second) -> first + "," + second, TreeMap::new));   // say how to merge
        Map<String, List<String>> grouped = Stream.of("gpt-a", "gpt-b", "bert-base")
                .collect(Collectors.groupingBy(m -> m.substring(0, m.indexOf('-')), TreeMap::new, Collectors.toList()));
        System.out.println(byFamily + " " + grouped);
    }
}` } },

      { t: "Optional done right",
        body: `<p><code>Optional&lt;T&gt;</code> is a container that holds either one value or nothing. It is designed as a <b>return type</b> for methods that may legitimately have no result (<code>findUser</code>, <code>stream.findFirst()</code>), so the possibility of absence is visible in the signature. Transform it with <code>map</code>, <code>flatMap</code> and <code>filter</code>, and get a value out with <code>orElse</code>, <code>orElseGet</code>, <code>orElseThrow</code> or <code>ifPresentOrElse</code>. Avoid <code>get()</code>, avoid <code>Optional</code> fields and parameters, never return <code>null</code> from a method whose return type is <code>Optional</code>, and remember that <code>orElse(x)</code> evaluates <code>x</code> even when a value is present, while <code>orElseGet(supplier)</code> only calls the supplier when needed.</p>`,
        code: { title: "Example", java: R`
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

public class Main {
    record User(String id, String email) {}
    static final Map<String, User> USERS = new HashMap<>();
    static {
        USERS.put("u1", new User("u1", "ada@example.com"));
        USERS.put("u2", new User("u2", null));
    }

    static Optional<User> findUser(String id) { return Optional.ofNullable(USERS.get(id)); }

    static String expensiveDefault() {
        System.out.println("  (computing default)");
        return "anonymous";
    }

    public static void main(String[] args) {
        for (String id : new String[]{"u1", "u2", "u9"}) {
            String domain = findUser(id)
                    .map(User::email)                                   // empty if the email is null
                    .map(e -> e.substring(e.indexOf('@') + 1))
                    .orElse("no email");
            System.out.println(id + " -> " + domain);
        }
        System.out.println(findUser("u1").map(User::id).orElseGet(Main::expensiveDefault));   // lazy
        System.out.println(findUser("u1").map(User::id).orElse(expensiveDefault()));          // eager
        findUser("u9").ifPresentOrElse(u -> System.out.println("found"), () -> System.out.println("not found"));
    }
}` },
        output: R`
u1 -> example.com
u2 -> no email
u9 -> no email
u1
  (computing default)
u1
not found`,
        works: `<p><code>map</code> applies the function only if a value is present, and if the function returns <code>null</code> the result is an empty Optional, so a missing user and a user without an email both flow to <code>orElse("no email")</code> without a single null check. The last two lines show the difference between <code>orElseGet</code> and <code>orElse</code>: both return "u1", but <code>orElse</code>'s argument was computed anyway.</p>`,
        steps: [
          "<code>Optional.ofNullable(v)</code> returns the shared <code>EMPTY</code> instance if <code>v</code> is null, otherwise a new Optional wrapping it.",
          "<code>map(f)</code> returns <code>EMPTY</code> immediately if empty; otherwise it calls <code>f</code> and wraps the result with <code>ofNullable</code>.",
          "<code>orElse(other)</code> is an ordinary method call, so Java evaluates the argument expression before the call, whether it will be used or not.",
          "<code>orElseGet(supplier)</code> receives a lambda and invokes it only on the empty path.",
        ],
        breaks: { t: "Calling get() on an empty Optional", lang: "java", code: R`
import java.util.List;
import java.util.Optional;

public class Main {
    public static void main(String[] args) {
        List<String> deployments = List.of("staging-eu", "staging-us");
        Optional<String> prod = deployments.stream().filter(d -> d.startsWith("prod")).findFirst();
        System.out.println("deploying to " + prod.get());
    }
}`, error: R`
Exception in thread "main" java.util.NoSuchElementException: No value present`,
          why: `<p><code>get()</code> on an empty Optional throws, with a message that says nothing about what was missing. It turns Optional back into the null check it was meant to replace, with a worse error. The empty case must be handled explicitly.</p>`,
          fix: R`
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> deployments = List.of("staging-eu", "staging-us");
        String target = deployments.stream().filter(d -> d.startsWith("prod")).findFirst()
                .orElse("staging-eu");                                       // a sensible default
        System.out.println("deploying to " + target);
        try {
            deployments.stream().filter(d -> d.startsWith("prod")).findFirst()
                    .orElseThrow(() -> new IllegalStateException("no production deployment configured"));
        } catch (IllegalStateException e) {
            System.out.println(e.getMessage());                              // or fail with a clear message
        }
    }
}` } },

      { t: "Parallel streams: when they help and how they break",
        body: `<p><code>.parallel()</code> splits the source into chunks, processes them on the shared <b>ForkJoinPool common pool</b> (by default one fewer worker than there are available processors, with the calling thread also helping), and combines the partial results. It helps for large, CPU-bound, easily split work (big arrays and ranges) where each element costs real computation. It hurts for small inputs, sources that split badly (<code>LinkedList</code>, <code>Stream.iterate</code>, I/O), and blocking work, which ties up the common pool that the whole JVM shares. Correctness requires the operations to be <b>stateless</b> and <b>non-interfering</b>, and reductions to be <b>associative</b> with a true <b>identity</b> value.</p>`,
        code: { title: "Example", java: R`
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.LongStream;

public class Main {
    public static void main(String[] args) {
        long sum = LongStream.rangeClosed(1, 1_000_000).parallel().sum();   // split, sum chunks, combine
        System.out.println("sum=" + sum);

        List<Integer> squares = IntStream.rangeClosed(1, 8).parallel()
                .map(x -> x * x).boxed().toList();                          // encounter order is preserved
        System.out.println(squares);

        int total = IntStream.rangeClosed(1, 10).parallel().reduce(0, Integer::sum);   // 0 is a true identity
        System.out.println("total=" + total);
    }
}` },
        output: R`
sum=500000500000
[1, 4, 9, 16, 25, 36, 49, 64]
total=55`,
        works: `<p>Addition is associative and 0 is its identity, so however the range is split, the partial sums combine to the same total. <code>toList</code> on an ordered stream reassembles the chunks in encounter order, so the output is the same as the sequential version even though the squares were computed on different threads.</p>`,
        steps: [
          "The terminal operation wraps the pipeline in a <code>ForkJoinTask</code>. The source's <code>Spliterator</code> is split in halves with <code>trySplit</code> until chunks reach a target size based on the input size and the common pool's parallelism.",
          "Halves are forked onto worker threads' deques; idle workers steal tasks from others (work stealing).",
          "Each leaf runs the reduction on its chunk, starting from the <b>identity</b> value.",
          "Parent tasks combine their children's results with the combiner, preserving left-to-right order for ordered operations.",
        ],
        breaks: { t: "A reduction whose identity is not an identity", lang: "java", code: R`
import java.util.stream.IntStream;

public class Main {
    public static void main(String[] args) {
        int base = 10;    // intent: 10 + (1 + 2 + ... + 10)
        int sequential = IntStream.rangeClosed(1, 10).reduce(base, Integer::sum);
        int parallel = IntStream.rangeClosed(1, 10).parallel().reduce(base, Integer::sum);
        System.out.println("sequential=" + sequential + " parallel=" + parallel);
    }
}`, error: R`
sequential=65 parallel=155`,
          why: `<p>The first argument of <code>reduce</code> is not a starting value; it is an identity that every leaf starts from (step 3). Sequentially there is one leaf, so 10 is added once. In parallel, this small range is split into ten single-element leaves, each adding 10, so 10 is counted ten times. The exact wrong answer depends on how the input is split, so code like this can pass tests on a laptop and fail on a server.</p>`,
          fix: R`
import java.util.stream.IntStream;

public class Main {
    public static void main(String[] args) {
        int base = 10;
        int parallel = base + IntStream.rangeClosed(1, 10).parallel().reduce(0, Integer::sum);   // 0 is the identity for +
        System.out.println("parallel=" + parallel);
    }
}` },
        warn: "Never call blocking I/O (HTTP calls to a model API, database queries) inside a parallel stream. It blocks common-pool threads that other parts of the JVM, including <code>CompletableFuture</code>'s default executor, depend on. Use an executor or virtual threads (chapter 9) instead." },
    ],
    scenario: `<p>An evaluation harness scores a model on 20,000 test prompts. Loading and grouping results is a stream pipeline: read JSONL lines, parse each into a record, <code>groupingBy</code> category with <code>averagingDouble(score)</code>, and <code>partitioningBy</code> pass or fail. The first version used <code>Collectors.toMap</code> keyed by prompt ID and crashed on duplicate IDs in a merged dataset; the fix was a merge function that kept the latest run. A well-meaning change added <code>.parallel()</code> to the pipeline that called the model API, which blocked the common pool and stalled unrelated <code>CompletableFuture</code> callbacks in the same JVM; model calls moved to a virtual-thread executor, and only the CPU-bound scoring stayed parallel.</p>`,
    pitfalls: [
      "Trying to modify local variables from inside a lambda; compute a result with the stream instead.",
      "Reusing a stream after a terminal operation.",
      "Putting side effects (logging, adding to shared lists) in <code>map</code> or <code>filter</code> and expecting them to run for every element; laziness and short-circuiting skip them.",
      "Using <code>Collectors.toMap</code> without a merge function when keys can repeat.",
      "Calling <code>Optional.get()</code>, or using <code>orElse(expensiveCall())</code> where <code>orElseGet</code> was meant.",
      "Adding <code>.parallel()</code> to small, I/O-bound or order-dependent pipelines, or using a reduce identity that is not an identity.",
    ],
    why: [
      ["Why must captured local variables be effectively final?", "A lambda captures a copy of the value when it is created, and it may run later or on another thread, after the method has returned. If the variable could change, the copy and the variable would disagree, so Java forbids reassignment instead."],
      ["Why are streams lazy?", "Laziness lets the library fuse all stages into a single pass, process each element through the whole pipeline, stop early for short-circuiting operations, and handle infinite sources. Eager stages would allocate an intermediate collection per stage."],
      ["Why is Optional meant for return types rather than fields or parameters?", "Its purpose is to make 'there may be no result' explicit at an API boundary. As a field it adds an allocation and is not serializable; as a parameter it forces callers to wrap values and still allows passing null. Overloads or nullable parameters with validation are clearer."],
    ],
    recall: [
      ["What makes an interface functional?", "Exactly one abstract method (default and static methods do not count)."],
      ["What are the four kinds of method reference?", "Static (Type::staticMethod), bound (obj::method), unbound (Type::instanceMethod) and constructor (Type::new)."],
      ["When do intermediate stream operations run?", "Only when a terminal operation pulls elements through the pipeline."],
      ["What is the difference between orElse and orElseGet?", "orElse evaluates its argument always; orElseGet calls the supplier only when the Optional is empty."],
      ["Which thread pool do parallel streams use?", "The ForkJoinPool common pool (plus the calling thread)."],
      ["What does Collectors.partitioningBy return?", "A Map&lt;Boolean, ...&gt; that always has both true and false keys."],
    ],
    quiz: [
      { q: "What does this print?", lang: "java", code: R`
Stream.of("a", "b", "c")
      .peek(s -> System.out.print(s))
      .filter(s -> s.equals("b"))
      .findFirst();
System.out.println();`, choices: ["abc", "ab", "b", "nothing"], answer: 1, explain: "Elements are pulled one at a time. \"a\" is peeked and rejected, \"b\" is peeked and accepted, and findFirst stops the pipeline, so \"c\" is never pulled." },
      { q: "What does this print?", lang: "java", code: R`
String s = null;
System.out.println(Optional.ofNullable(s).map(String::toUpperCase).orElse("empty"));`, choices: ["null", "empty", "NullPointerException", "NULL"], answer: 1, explain: "ofNullable(null) is empty, map does nothing on an empty Optional, and orElse supplies the default." },
      { q: "What does this print?", lang: "java", code: R`
System.out.println(Stream.of("a", "bb", "cc", "d")
        .collect(Collectors.groupingBy(String::length, Collectors.counting())));`, choices: ["{1=2, 2=2}", "{a=1, bb=1, cc=1, d=1}", "[2, 2]", "{2=2, 1=2}"], answer: 0, explain: "Strings are grouped by length and each group is counted: two of length 1 and two of length 2. The default HashMap prints small Integer keys in ascending order." },
      { q: "Which pipeline is the best candidate for .parallel()?", choices: ["Calling a model API for each of 50 prompts", "Summing a function over 100 million array elements", "Processing the lines of a file in order with a stateful counter", "Iterating a LinkedList of 20 items"], answer: 1, explain: "Large, CPU-bound work over a source that splits evenly benefits most. Blocking I/O, stateful or order-dependent logic, and tiny inputs do not." },
    ],
  },

  /* ------------------------------------------------------------------ 9 */
  {
    id: "concurrency", title: "Concurrency: threads, executors, the Java Memory Model and virtual threads",
    lead: "Run work in parallel correctly: threads and executors, CompletableFuture pipelines, locks, volatile and the happens-before rules of the Java Memory Model, atomics and concurrent collections, and Java 21's virtual threads with their pinning pitfall.",
    body: `<p>A Java program can run many <b>threads</b> at once, all sharing the same heap. That sharing is what makes concurrency fast and what makes it hard: two threads that read and write the same object without coordination can see stale values, half-finished updates, or updates that vanish. The <b>Java Memory Model</b> (JMM, chapter 17 of the language specification) defines exactly when a write by one thread is guaranteed to be visible to a read by another. The rest of <code>java.util.concurrent</code> (executors, futures, locks, atomics, concurrent collections) is built on those rules so that you rarely need to reason about them directly.</p>
<p>Two kinds of thread exist since Java 21. <b>Platform threads</b> are thin wrappers around operating-system threads: expensive to create, each with a large fixed stack, so a server can afford thousands but not millions. <b>Virtual threads</b> are scheduled by the JVM onto a small pool of platform "carrier" threads and cost about as much as an object, so a server can run one per request, even with hundreds of thousands of concurrent requests that mostly wait on I/O.</p>`,
    sections: [
      { t: "Threads and the ExecutorService",
        body: `<p>You can start a <code>Thread</code> directly, but production code submits <b>tasks</b> to an <code>ExecutorService</code>, which owns a set of threads and a queue. <code>submit</code> takes a <code>Runnable</code> (no result) or a <code>Callable</code> (returns a value, may throw) and returns a <code>Future</code>, whose <code>get()</code> blocks until the result is ready and rethrows any failure wrapped in <code>ExecutionException</code>. Since Java 19 an <code>ExecutorService</code> is <code>AutoCloseable</code>: <code>close()</code> stops accepting tasks and waits for the submitted ones to finish, so try-with-resources gives every task a clear lifetime.</p>`,
        code: { title: "Example", java: R`
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Main {
    static String embed(String doc) throws InterruptedException {
        Thread.sleep(50);                              // pretend this is a network call
        return doc + ":" + doc.length();
    }

    public static void main(String[] args) throws Exception {
        Thread t = new Thread(() -> System.out.println("hello from " + Thread.currentThread().getName()), "worker-1");
        t.start();
        t.join();                                      // wait for it to finish

        List<String> docs = List.of("alpha", "beta", "gamma", "delta");
        try (ExecutorService pool = Executors.newFixedThreadPool(4)) {
            List<Future<String>> futures = new ArrayList<>();
            for (String d : docs) futures.add(pool.submit(() -> embed(d)));   // a Callable
            for (Future<String> f : futures) System.out.println(f.get());     // results in submission order
        }                                              // close(): shut down and wait
        System.out.println("pool closed");
    }
}` },
        output: R`
hello from worker-1
alpha:5
beta:4
gamma:5
delta:5
pool closed`,
        works: `<p>The four tasks run concurrently on four pool threads, so the whole batch takes about one sleep, not four. The results print in submission order regardless of which task finished first, because the loop calls <code>get()</code> on the futures in order, waiting for each.</p>`,
        steps: [
          "<code>t.start()</code> asks the OS to create a native thread, which calls <code>run()</code>. <code>t.join()</code> blocks until it terminates, and everything the thread did is then visible to the caller.",
          "<code>newFixedThreadPool(4)</code> creates a <code>ThreadPoolExecutor</code> with 4 worker threads and an unbounded <code>LinkedBlockingQueue</code> of tasks.",
          "<code>submit</code> wraps the <code>Callable</code> in a <code>FutureTask</code> and queues it; an idle worker takes it from the queue and runs it.",
          "When the task returns, <code>FutureTask</code> stores the result (or the exception) and wakes any thread blocked in <code>get()</code>.",
          "<code>close()</code> calls <code>shutdown()</code> and then waits until all queued and running tasks have finished.",
        ],
        breaks: { t: "A failing task that nobody checks", lang: "java", code: R`
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class Main {
    public static void main(String[] args) {
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            pool.submit(() -> {
                System.out.println("indexing batch 7");
                throw new IllegalArgumentException("bad document in batch 7");
            });
        }
        System.out.println("all batches done");
    }
}`, error: R`
indexing batch 7
all batches done`,
          why: `<p>The task threw, but <code>FutureTask</code> caught the exception and stored it in the future (step 4). Nothing ever called <code>get()</code>, so the exception was never rethrown or logged. The program reports success. With <code>execute</code> instead of <code>submit</code>, the exception would at least reach the thread's uncaught exception handler and be printed.</p>`,
          fix: R`
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Main {
    public static void main(String[] args) throws InterruptedException {
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Future<?> batch = pool.submit(() -> {
                System.out.println("indexing batch 7");
                throw new IllegalArgumentException("bad document in batch 7");
            });
            try {
                batch.get();
            } catch (ExecutionException e) {
                System.out.println("batch failed: " + e.getCause().getMessage());   // the real exception
            }
        }
    }
}` } },

      { t: "CompletableFuture: composing asynchronous steps",
        body: `<p>A <code>CompletableFuture</code> is a future you can attach further steps to, building a pipeline that runs as results become available, without blocking a thread to wait. <code>supplyAsync</code> starts work on an executor, <code>thenApply</code> transforms a result, <code>thenCompose</code> chains another asynchronous step (like <code>flatMap</code>), <code>thenCombine</code> joins two independent futures, <code>allOf</code> waits for many, and <code>exceptionally</code>, <code>handle</code>, <code>orTimeout</code> and <code>completeOnTimeout</code> deal with failure and slowness. Always pass your own executor for blocking work: the default is the shared ForkJoinPool common pool.</p>`,
        code: { title: "Example", java: R`
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

public class Main {
    static String sleepThen(long ms, String value) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return value;
    }

    public static void main(String[] args) {
        try (ExecutorService io = Executors.newFixedThreadPool(4)) {
            CompletableFuture<List<String>> docs = CompletableFuture.supplyAsync(
                    () -> List.of(sleepThen(100, "doc-a"), "doc-b"), io);          // retrieval
            CompletableFuture<String> profile = CompletableFuture.supplyAsync(
                    () -> sleepThen(100, "tier=pro"), io);                          // runs at the same time

            CompletableFuture<String> answer = docs
                    .thenCombine(profile, (d, p) -> "prompt with " + d + " for " + p)
                    .thenCompose(prompt -> CompletableFuture.supplyAsync(
                            () -> "answer(" + prompt.length() + " chars)", io))      // another async step
                    .thenApply(String::toUpperCase);
            System.out.println(answer.join());

            CompletableFuture<String> slow = CompletableFuture
                    .supplyAsync(() -> sleepThen(1_000, "late answer"), io)
                    .completeOnTimeout("fallback answer", 200, TimeUnit.MILLISECONDS);
            System.out.println(slow.join());
        }
    }
}` },
        output: R`
ANSWER(39 CHARS)
fallback answer`,
        works: `<p>Retrieval and the profile lookup run in parallel; <code>thenCombine</code> fires when both are done, so the total wait is one sleep, not two. Each later stage runs when its input completes. The slow call is completed with a fallback after 200 ms; the original task keeps running in the background (the executor's <code>close()</code> waits for it), but nobody waits for its answer.</p>`,
        steps: [
          "<code>supplyAsync(supplier, io)</code> creates an incomplete future and submits a task to <code>io</code> that will complete it with the supplier's result.",
          "<code>thenCombine</code> registers a dependent action on both futures. Whichever completes second triggers the action, on the thread that completed it (or immediately on the caller, if both were already done).",
          "<code>thenCompose</code> runs its function to obtain a new future and completes its own result when that inner future completes, which flattens future-of-future into one future.",
          "<code>completeOnTimeout</code> schedules a timer; if the future is still incomplete when it fires, the timer completes it with the fallback value. The first completion wins.",
          "<code>join()</code> blocks the calling thread until the final stage is complete. Like <code>get()</code>, but it throws an unchecked <code>CompletionException</code> instead of <code>ExecutionException</code>.",
        ],
        breaks: { t: "An exception travelling through the pipeline", lang: "java", code: R`
import java.util.concurrent.CompletableFuture;

public class Main {
    public static void main(String[] args) {
        CompletableFuture<String> call = CompletableFuture.supplyAsync(() -> {
            throw new IllegalStateException("model overloaded");
        });
        String result = call.thenApply(String::toUpperCase).join();
        System.out.println(result);
    }
}`, error: R`
Exception in thread "main" java.util.concurrent.CompletionException: java.lang.IllegalStateException: model overloaded`,
          why: `<p>When the supplier throws, its future completes <b>exceptionally</b>. Dependent stages like <code>thenApply</code> are skipped and complete exceptionally with the same cause, so the failure flows to the end of the pipeline, where <code>join()</code> rethrows it wrapped in <code>CompletionException</code> (step 5). Nothing in the pipeline handled it.</p>`,
          fix: R`
import java.util.concurrent.CompletableFuture;

public class Main {
    public static void main(String[] args) {
        CompletableFuture<String> call = CompletableFuture.supplyAsync(() -> {
            throw new IllegalStateException("model overloaded");
        });
        String result = call.thenApply(String::toUpperCase)
                .exceptionally(e -> "fallback: " + e.getCause().getMessage())   // e is the CompletionException
                .join();
        System.out.println(result);
    }
}` } },

      { t: "synchronized, intrinsic locks and wait/notify",
        body: `<p>Every Java object has an intrinsic lock, called its <b>monitor</b>. A <code>synchronized</code> block or method acquires it on entry and releases it on exit, including exit by exception, and only one thread can hold a given monitor at a time. It provides two guarantees: <b>mutual exclusion</b> (the block's steps cannot interleave with another thread's synchronized steps on the same lock) and <b>visibility</b> (everything a thread wrote before releasing the lock is visible to the next thread that acquires it). Locks are <b>reentrant</b>: a thread that holds a monitor can enter it again. <code>wait</code>, <code>notify</code> and <code>notifyAll</code> let threads wait for a condition, and may only be called while holding that object's monitor. <code>java.util.concurrent.locks.ReentrantLock</code> offers the same semantics plus <code>tryLock</code>, timeouts and fairness.</p>`,
        code: { title: "Example", java: R`
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.locks.ReentrantLock;

public class Main {
    static final class Stats {
        private final Object lock = new Object();     // a private lock that outside code cannot grab
        private long requests;
        private long tokens;

        void record(int t) {
            synchronized (lock) {                      // both fields change together
                requests++;
                tokens += t;
            }
        }

        String snapshot() {
            synchronized (lock) {
                return requests + " requests, " + tokens + " tokens";
            }
        }
    }

    public static void main(String[] args) throws InterruptedException {
        Stats stats = new Stats();
        List<Thread> threads = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            Thread t = new Thread(() -> { for (int j = 0; j < 100_000; j++) stats.record(3); });
            threads.add(t);
            t.start();
        }
        for (Thread t : threads) t.join();
        System.out.println(stats.snapshot());

        ReentrantLock lock = new ReentrantLock();
        lock.lock();
        try {
            System.out.println("held by me: " + lock.isHeldByCurrentThread() + ", hold count " + lock.getHoldCount());
        } finally {
            lock.unlock();                             // always unlock in finally
        }
    }
}` },
        output: R`
400000 requests, 1200000 tokens
held by me: true, hold count 1`,
        works: `<p>Four threads each record 100,000 requests, and none is lost, because each <code>requests++; tokens += t</code> pair runs while holding the lock, so no other thread can interleave its own read-modify-write in the middle. Without the lock, both counters would usually end up lower than expected, and the two fields could disagree with each other.</p>`,
        steps: [
          "A <code>synchronized</code> block compiles to <code>monitorenter</code> on the lock object, the body, and <code>monitorexit</code>; javac also adds an exception handler that runs <code>monitorexit</code> and rethrows, so the lock is released on any exit.",
          "<code>monitorenter</code> on an uncontended lock is a cheap atomic compare-and-swap on the object's header. Under contention the JVM inflates it into a full monitor where waiting threads are parked by the OS.",
          "Releasing a monitor <b>happens-before</b> every later acquisition of the same monitor, so the writes inside the block are visible to the next thread that enters.",
          "<code>wait()</code> must be called while holding the monitor: it atomically releases the lock and suspends the thread until a <code>notify</code>, then reacquires the lock before returning.",
        ],
        breaks: { t: "Calling wait without holding the monitor", lang: "java", code: R`
public class Main {
    private static final Object lock = new Object();
    private static String result;

    static String takeResult() throws InterruptedException {
        while (result == null) lock.wait();     // forgot to synchronize on lock
        return result;
    }

    public static void main(String[] args) throws InterruptedException {
        System.out.println(takeResult());
    }
}`, error: R`
Exception in thread "main" java.lang.IllegalMonitorStateException: current thread is not owner`,
          why: `<p><code>wait</code> has to release the monitor atomically with going to sleep (step 4). The calling thread does not own <code>lock</code>'s monitor, so there is nothing to release, and the JVM throws immediately. The rule exists to prevent the "lost wake-up" race: checking the condition and starting to wait must happen under the same lock that the notifier uses.</p>`,
          fix: R`
public class Main {
    private static final Object lock = new Object();
    private static String result;

    static String takeResult() throws InterruptedException {
        synchronized (lock) {
            while (result == null) lock.wait();   // always wait in a loop: wake-ups can be spurious
            return result;
        }
    }

    public static void main(String[] args) throws InterruptedException {
        Thread producer = new Thread(() -> {
            synchronized (lock) {
                result = "embedding ready";
                lock.notifyAll();
            }
        });
        producer.start();
        System.out.println(takeResult());
    }
}` },
        tip: "Prefer higher-level tools over <code>wait</code>/<code>notify</code>: a <code>BlockingQueue</code>, <code>CountDownLatch</code>, <code>Semaphore</code> or <code>CompletableFuture</code> expresses the same coordination with far fewer ways to get it wrong." },

      { t: "volatile and the Java Memory Model",
        body: `<p>Without synchronisation, the JMM does not promise that one thread ever sees another thread's write, or sees writes in the order they were made. Compilers keep values in registers and reorder instructions, and CPUs buffer stores. The JMM's guarantee is phrased as <b>happens-before</b>: if action A happens-before action B, then A's effects are visible to B. The main edges are: program order within one thread; unlocking a monitor before a later lock of it; a write to a <code>volatile</code> field before a later read of that field; <code>Thread.start()</code> before anything the started thread does; and everything a thread does before another thread's <code>join()</code> on it returns. Happens-before is transitive, which is what makes <b>safe publication</b> work: write the data, then write a volatile flag; a reader that sees the flag also sees the data.</p>`,
        diagram: D.flow([{ t: "payload = 42", s: "plain write", c: "acc" }, { t: "ready = true", s: "volatile write", c: "vio" }, { t: "reads ready == true", s: "volatile read", c: "vio" }, { t: "reads payload", s: "guaranteed 42", c: "alt" }]),
        caption: "Program order plus the volatile edge plus program order: the plain write is visible to the reader.",
        code: { title: "Example", java: R`
public class Main {
    static int payload;                       // a plain field
    static volatile boolean ready;            // the volatile flag publishes it

    static final class Worker implements Runnable {
        private volatile boolean running = true;
        long iterations;
        @Override public void run() { while (running) iterations++; }
        void stop() { running = false; }
    }

    public static void main(String[] args) throws InterruptedException {
        Thread consumer = new Thread(() -> {
            while (!ready) Thread.onSpinWait();                          // re-reads the volatile each time
            System.out.println("consumer sees payload " + payload);     // guaranteed to be 42
        });
        consumer.start();
        payload = 42;                         // 1: plain write
        ready = true;                         // 2: volatile write publishes everything before it
        consumer.join();

        Worker w = new Worker();
        Thread t = new Thread(w);
        t.start();
        Thread.sleep(50);
        w.stop();                             // the worker is guaranteed to see this write
        t.join();
        System.out.println("worker stopped, did work: " + (w.iterations > 0));
    }
}` },
        output: R`
consumer sees payload 42
worker stopped, did work: true`,
        works: `<p>The main thread writes <code>payload</code> and then the volatile <code>ready</code>. When the consumer reads <code>ready == true</code>, the chain "payload write, then (program order) ready write, then (volatile edge) ready read, then (program order) payload read" guarantees it reads 42. The worker loop re-reads the volatile <code>running</code> field on every iteration, so it stops promptly after <code>stop()</code>.</p>`,
        steps: [
          "The JIT is allowed to keep a plain field in a register for a whole loop, because nothing in a single thread's semantics says it can change. A <code>volatile</code> read must be performed from memory every time.",
          "A volatile write may not be reordered with earlier reads or writes, and a volatile read may not be reordered with later ones. The JIT emits the fences or special instructions the CPU needs (on x86, a locked instruction after volatile stores; on ARM64, store-release and load-acquire instructions).",
          "The consumer's loop eventually reads <code>true</code>; by the volatile rule, the write of <code>ready</code> happens-before that read.",
          "By transitivity with program order, <code>payload = 42</code> happens-before the consumer's read of <code>payload</code>, so the value must be 42, never 0.",
        ],
        breaks: { t: "volatile does not make ++ atomic", lang: "java", code: R`
import java.util.concurrent.CountDownLatch;

public class Main {
    static volatile int count = 0;

    public static void main(String[] args) throws InterruptedException {
        CountDownLatch aHasRead = new CountDownLatch(1);
        CountDownLatch bHasWritten = new CountDownLatch(1);

        Thread a = new Thread(() -> {
            int read = count;                // count++ step 1: read (0)
            aHasRead.countDown();
            await(bHasWritten);              // A pauses between its read and its write
            count = read + 1;                // step 3: write 1, overwriting B's update
        });
        Thread b = new Thread(() -> {
            await(aHasRead);
            count++;                         // B runs a whole read-increment-write: 0 to 1
            bHasWritten.countDown();
        });
        a.start();
        b.start();
        a.join();
        b.join();
        System.out.println("two increments, count = " + count);
    }

    static void await(CountDownLatch latch) {
        try {
            latch.await();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`, error: R`
two increments, count = 1`,
          why: `<p><code>count++</code> is three steps: read, add, write. Thread A is written out step by step here, and the latches force the unlucky interleaving that happens by chance under real load. <code>volatile</code> guarantees that each read and write goes to memory and is visible (steps 1 to 3), but it does not make the three steps one indivisible action, so B's update is lost.</p>`,
          fix: R`
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static final AtomicInteger count = new AtomicInteger();

    public static void main(String[] args) throws InterruptedException {
        CountDownLatch aHasRead = new CountDownLatch(1);
        CountDownLatch bHasWritten = new CountDownLatch(1);

        Thread a = new Thread(() -> {
            int read = count.get();
            aHasRead.countDown();
            await(bHasWritten);
            while (!count.compareAndSet(read, read + 1)) {   // fails if someone changed it: retry
                read = count.get();
            }
        });
        Thread b = new Thread(() -> {
            await(aHasRead);
            count.incrementAndGet();                          // an atomic read-modify-write
            bHasWritten.countDown();
        });
        a.start();
        b.start();
        a.join();
        b.join();
        System.out.println("two increments, count = " + count.get());
    }

    static void await(CountDownLatch latch) {
        try {
            latch.await();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}` },
        warn: "A data race (two threads accessing a variable without a happens-before order, at least one writing) does not throw anything. It produces wrong answers rarely and unpredictably, usually under production load. Make shared mutable state either immutable, confined to one thread, guarded by a lock, or held in an atomic or concurrent type." },

      { t: "Atomics and concurrent collections",
        body: `<p>The <code>java.util.concurrent.atomic</code> classes (<code>AtomicInteger</code>, <code>AtomicLong</code>, <code>AtomicReference</code>) perform single-variable read-modify-write operations atomically using the CPU's <b>compare-and-swap</b> (CAS) instruction, without locks. <code>LongAdder</code> spreads a hot counter over several cells to avoid contention and sums them on read. The concurrent collections make compound operations atomic: <code>ConcurrentHashMap.merge</code>, <code>compute</code> and <code>computeIfAbsent</code> update one key atomically, and blocking queues (<code>ArrayBlockingQueue</code>, <code>LinkedBlockingQueue</code>) hand work between producer and consumer threads, with bounded queues providing back-pressure.</p>`,
        code: { title: "Example", java: R`
import java.util.List;
import java.util.TreeMap;
import java.util.concurrent.*;
import java.util.concurrent.atomic.LongAdder;

public class Main {
    public static void main(String[] args) throws Exception {
        ConcurrentHashMap<String, Integer> counts = new ConcurrentHashMap<>();
        LongAdder total = new LongAdder();
        List<String> words = List.of("java", "jvm", "java", "gc", "jvm", "java");
        try (ExecutorService pool = Executors.newFixedThreadPool(4)) {
            for (int i = 0; i < 1_000; i++) {
                pool.submit(() -> {
                    for (String w : words) {
                        counts.merge(w, 1, Integer::sum);     // atomic per key
                        total.increment();                     // striped, low-contention counter
                    }
                });
            }
        }
        System.out.println(new TreeMap<>(counts) + " total=" + total.sum());

        BlockingQueue<String> queue = new ArrayBlockingQueue<>(2);     // bounded: back-pressure
        Thread consumer = new Thread(() -> {
            try {
                for (String job; !(job = queue.take()).equals("STOP"); ) System.out.println("processed " + job);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        });
        consumer.start();
        for (String job : List.of("j1", "j2", "j3", "STOP")) queue.put(job);   // put blocks while full
        consumer.join();
    }
}` },
        output: R`
{gc=1000, java=3000, jvm=2000} total=6000
processed j1
processed j2
processed j3`,
        works: `<p>A thousand tasks on four threads update shared counters concurrently and every update counts, because <code>merge</code> performs "read old value, add one, store" as one atomic step per key, and <code>LongAdder.increment</code> is atomic too. The queue holds at most two jobs, so the producer blocks in <code>put</code> whenever the consumer falls behind, and the "STOP" poison pill ends the consumer.</p>`,
        steps: [
          "<code>AtomicInteger.incrementAndGet</code> loops: read the value, try <code>compareAndSet(old, old + 1)</code>, which the CPU executes as one instruction (<code>lock cmpxchg</code> on x86) that succeeds only if the value is still <code>old</code>.",
          "<code>LongAdder</code> keeps a base value plus an array of cells; when CAS on the base fails under contention, threads switch to different cells, and <code>sum()</code> adds them all.",
          "<code>ConcurrentHashMap.merge</code> locks only the single bucket involved (or uses CAS for an empty bucket), so updates to different keys proceed in parallel.",
          "<code>ArrayBlockingQueue.put</code> takes the queue's lock and, if the queue is full, waits on a <code>notFull</code> condition; <code>take</code> signals that condition after removing an element.",
        ],
        breaks: { t: "Check-then-act on a concurrent map", lang: "java", code: R`
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static final ConcurrentHashMap<String, String> cache = new ConcurrentHashMap<>();
    static final AtomicInteger modelLoads = new AtomicInteger();
    static final CountDownLatch bothChecked = new CountDownLatch(2);

    static String loadModel(String name) {
        modelLoads.incrementAndGet();          // imagine 20 seconds and 4 GB of GPU memory
        return "weights:" + name;
    }

    static String get(String name) {
        String m = cache.get(name);            // check
        if (m == null) {
            bothChecked.countDown();
            try { bothChecked.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            m = loadModel(name);               // act: both threads get here
            cache.put(name, m);
        }
        return m;
    }

    public static void main(String[] args) throws InterruptedException {
        Thread t1 = new Thread(() -> get("small"));
        Thread t2 = new Thread(() -> get("small"));
        t1.start();
        t2.start();
        t1.join();
        t2.join();
        System.out.println("model loads: " + modelLoads.get());
    }
}`, error: R`
model loads: 2`,
          why: `<p>Each call to <code>get</code> and <code>put</code> is atomic on its own, but the sequence "get, see null, load, put" is not. The latch forces the interleaving that real traffic produces by chance: both threads see the key missing before either stores it, so the expensive load runs twice. A thread-safe collection does not make a sequence of calls on it thread-safe.</p>`,
          fix: R`
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

public class Main {
    static final ConcurrentHashMap<String, String> cache = new ConcurrentHashMap<>();
    static final AtomicInteger modelLoads = new AtomicInteger();

    static String loadModel(String name) {
        modelLoads.incrementAndGet();
        return "weights:" + name;
    }

    static String get(String name) {
        return cache.computeIfAbsent(name, Main::loadModel);   // check and act as one atomic step
    }

    public static void main(String[] args) throws InterruptedException {
        Thread t1 = new Thread(() -> get("small"));
        Thread t2 = new Thread(() -> get("small"));
        t1.start();
        t2.start();
        t1.join();
        t2.join();
        System.out.println("model loads: " + modelLoads.get());
    }
}` } },

      { t: "Virtual threads (Java 21), pinning and structured concurrency",
        body: `<p>A <b>virtual thread</b> (JEP 444, final in Java 21) is a <code>Thread</code> managed by the JVM rather than the OS. When a virtual thread blocks on I/O, <code>sleep</code>, a lock from <code>java.util.concurrent</code> or a blocking queue, the JVM <b>unmounts</b> it: its stack is saved to the heap and its carrier thread is free to run another virtual thread. When the operation completes, it is mounted again, possibly on a different carrier. So plain blocking code ("thread per request") scales to very high concurrency without reactive or callback-style code. Virtual threads do not make CPU-bound code faster, should not be pooled (create one per task), and in Java 21 have one important pitfall: a virtual thread that blocks while inside a <code>synchronized</code> block <b>pins</b> its carrier, which cannot be released (Java 24 removed this limitation with JEP 491).</p>
<p><b>Structured concurrency</b> (<code>StructuredTaskScope</code>) treats a group of subtasks as one unit with one lifetime, so that if one fails the others are cancelled. It is a <b>preview</b> API in Java 21 and was still in preview in Java 25, where it was redesigned around <code>StructuredTaskScope.open()</code>, so do not use it in production code without accepting API changes. <b>Scoped values</b>, a safer alternative to <code>ThreadLocal</code> for sharing request context with many virtual threads, became final in Java 25.</p>`,
        diagram: D.flow([[{ t: "virtual thread 1", s: "blocked: HTTP", c: "acc" }, { t: "virtual thread 2", s: "running", c: "acc" }, { t: "virtual thread 3", s: "blocked: DB", c: "acc" }], { t: "carrier threads", s: "ForkJoinPool, about one per core", c: "vio" }, { t: "OS threads", s: "on CPU cores", c: "alt" }]),
        caption: "Many virtual threads share a few carriers. Blocked virtual threads are parked on the heap and use no carrier.",
        syntax: R`
Thread.ofVirtual().name("worker").start(task);          // one virtual thread
Thread.startVirtualThread(task);
try (var ex = Executors.newVirtualThreadPerTaskExecutor()) { ex.submit(task); }

// Java 21 preview (javac --release 21 --enable-preview); the API changed in later previews
try (var scope = new StructuredTaskScope.ShutdownOnFailure()) {
    Subtask<List<String>> docs = scope.fork(() -> retrieve(query));
    Subtask<String> user = scope.fork(() -> loadProfile(userId));
    scope.join().throwIfFailed();               // wait for both; rethrow the first failure
    return answer(docs.get(), user.get());
}`, lang: "java",
        code: { title: "Example", java: R`
import java.time.Duration;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;

public class Main {
    public static void main(String[] args) throws Exception {
        long start = System.nanoTime();
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<Integer>> futures = IntStream.range(0, 10_000)
                    .mapToObj(i -> executor.submit(() -> {
                        Thread.sleep(Duration.ofMillis(200));    // blocking: the virtual thread unmounts
                        return i;
                    }))
                    .toList();
            long sum = 0;
            for (Future<Integer> f : futures) sum += f.get();
            System.out.println("10000 tasks, sum of ids = " + sum);
        }
        long ms = (System.nanoTime() - start) / 1_000_000;
        System.out.println("finished in under 5 seconds: " + (ms < 5_000));

        Thread vt = Thread.ofVirtual().name("vt-demo").start(() ->
                System.out.println(Thread.currentThread().getName() + " virtual=" + Thread.currentThread().isVirtual()));
        vt.join();
    }
}` },
        output: R`
10000 tasks, sum of ids = 49995000
finished in under 5 seconds: true
vt-demo virtual=true`,
        works: `<p>Ten thousand tasks each block for 200 ms, yet the batch finishes in well under a second on an ordinary laptop, because a sleeping virtual thread holds no carrier thread. With a fixed pool of, say, 100 platform threads, the same work would take at least 20 seconds (100 batches of 200 ms), and 10,000 platform threads would cost gigabytes of reserved stack.</p>`,
        steps: [
          "<code>newVirtualThreadPerTaskExecutor</code> starts a new virtual thread for each submitted task. Creating one allocates a small object and a stack chunk on the heap; there is no OS call.",
          "The scheduler (a <code>ForkJoinPool</code> with about one carrier per core) mounts the virtual thread on a carrier, which runs its code.",
          "<code>Thread.sleep</code> on a virtual thread parks it: its frames are copied to the heap, it is unmounted, and the carrier picks up another virtual thread. A timer later makes it runnable again.",
          "Blocking socket reads, <code>BlockingQueue.take</code>, <code>ReentrantLock.lock</code> and most JDK blocking calls park the same way. In Java 21, <code>synchronized</code> and native frames cannot be unmounted, so blocking inside them pins the carrier.",
        ],
        breaks: { t: "Blocking inside synchronized pins the carrier (Java 21)", lang: "java", code: R`
public class Main {
    static final Object LOCK = new Object();

    public static void main(String[] args) throws Exception {
        // Only to make the effect visible: one carrier thread and no compensation.
        System.setProperty("jdk.virtualThreadScheduler.parallelism", "1");
        System.setProperty("jdk.virtualThreadScheduler.maxPoolSize", "1");

        long[] aDone = new long[1], bRan = new long[1];
        Thread a = Thread.ofVirtual().start(() -> {
            synchronized (LOCK) {
                sleep(500);                       // blocks while holding a monitor: pinned
            }
            aDone[0] = System.nanoTime();
        });
        Thread.sleep(100);
        Thread b = Thread.ofVirtual().start(() -> bRan[0] = System.nanoTime());
        a.join();
        b.join();
        System.out.println("B ran while A was sleeping: " + (bRan[0] < aDone[0]));
    }

    static void sleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
}`, error: R`
B ran while A was sleeping: false`,
          why: `<p>A blocks in <code>sleep</code> while holding a monitor, so on Java 21 it cannot unmount (step 4) and its carrier stays blocked for the full 500 ms. With only one carrier, B cannot run until A finishes. In a real server with a few carriers, a handful of requests blocking inside <code>synchronized</code> (for example in an older JDBC driver) can stall every other request. Diagnose it with JFR's <code>jdk.VirtualThreadPinned</code> event, or <code>-Djdk.tracePinnedThreads=full</code> on Java 21.</p>`,
          fix: R`
import java.util.concurrent.locks.ReentrantLock;

public class Main {
    static final ReentrantLock LOCK = new ReentrantLock();

    public static void main(String[] args) throws Exception {
        System.setProperty("jdk.virtualThreadScheduler.parallelism", "1");
        System.setProperty("jdk.virtualThreadScheduler.maxPoolSize", "1");

        long[] aDone = new long[1], bRan = new long[1];
        Thread a = Thread.ofVirtual().start(() -> {
            LOCK.lock();                          // j.u.c. locks let a virtual thread unmount
            try {
                sleep(500);
            } finally {
                LOCK.unlock();
            }
            aDone[0] = System.nanoTime();
        });
        Thread.sleep(100);
        Thread b = Thread.ofVirtual().start(() -> bRan[0] = System.nanoTime());
        a.join();
        b.join();
        System.out.println("B ran while A was sleeping: " + (bRan[0] < aDone[0]));
    }

    static void sleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }
}` },
        fact: "Virtual threads came out of Project Loom, which started in 2017. They were previewed in Java 19 and 20 and finalised in Java 21 (JEP 444). Spring Boot 3.2 and later can run request handling on virtual threads with one property, <code>spring.threads.virtual.enabled=true</code>." },
    ],
    scenario: `<p>A RAG gateway receives a question, runs three calls in parallel (vector search, keyword search, user profile), then calls an LLM and streams the answer. On a fixed pool of 200 platform threads it topped out at about 200 concurrent requests, since each thread spent most of its time waiting on the network. Moving request handling to virtual threads raised concurrency by more than an order of magnitude with the same blocking code, but p99 latency spiked under load: a legacy metrics library wrapped every call in <code>synchronized</code> while doing a blocking write, pinning the carriers. JFR's <code>jdk.VirtualThreadPinned</code> events pointed straight at it, and replacing the monitor with a <code>ReentrantLock</code> fixed it. The fan-out uses <code>CompletableFuture.allOf</code> with a dedicated executor and <code>orTimeout</code>, and a per-model cache uses <code>computeIfAbsent</code> so concurrent first requests load each model once.</p>`,
    pitfalls: [
      "Sharing mutable fields between threads without a lock, volatile, atomic or concurrent collection.",
      "Believing <code>volatile</code> makes <code>count++</code> atomic; it only gives visibility and ordering.",
      "Check-then-act sequences (<code>get</code> then <code>put</code>) on concurrent maps instead of <code>computeIfAbsent</code>, <code>merge</code> or <code>putIfAbsent</code>.",
      "Submitting tasks and never calling <code>get()</code> or <code>join()</code>, so failures disappear.",
      "Running blocking calls on the ForkJoinPool common pool (parallel streams, <code>supplyAsync</code> without an executor).",
      "Pooling virtual threads, or blocking inside <code>synchronized</code> on Java 21, which pins the carrier thread.",
      "Calling <code>wait</code> outside a synchronized block, or with <code>if</code> instead of a <code>while</code> loop.",
    ],
    why: [
      ["Why does the JMM need happens-before at all?", "Compilers and CPUs reorder and cache memory operations for speed, which is invisible to a single thread but visible to others. Happens-before is the contract that says which orderings must be preserved across threads, so the JIT and hardware can optimise everything else."],
      ["Why are virtual threads cheap?", "They are scheduled by the JVM, not the OS. Their stacks live on the heap and grow as needed, and a blocked virtual thread is just an object waiting to be resumed, so millions can exist while only a few carrier threads actually run."],
      ["Why is LongAdder faster than AtomicLong under contention?", "With AtomicLong every thread CASes the same memory location, so failed CAS attempts and cache-line ping-pong grow with thread count. LongAdder lets threads update different cells and only sums them when read."],
    ],
    recall: [
      ["Name four happens-before edges.", "Program order; monitor unlock before later lock; volatile write before later read; Thread.start before the thread's actions; thread's actions before join returns."],
      ["What does Future.get() throw if the task failed?", "ExecutionException, with the task's exception as the cause."],
      ["What does CompletableFuture.join() throw on failure?", "CompletionException (unchecked) wrapping the cause."],
      ["What is CAS?", "Compare-and-swap: atomically set a variable to a new value only if it still holds the expected old value."],
      ["What pins a virtual thread in Java 21?", "Blocking while inside a synchronized block or method, or inside a native frame."],
      ["Is StructuredTaskScope final in Java 21?", "No, it is a preview API in Java 21 and was still in preview in Java 25."],
    ],
    quiz: [
      { q: "Which statement about volatile is true?", choices: ["It makes count++ atomic", "It guarantees visibility and ordering of reads and writes of that field", "It locks the object", "It is only meaningful on 32-bit JVMs"], answer: 1, explain: "volatile creates happens-before edges between a write and later reads and forbids certain reorderings. Compound operations like ++ still need atomics or locks." },
      { q: "What does this print?", lang: "java", code: R`
var f = java.util.concurrent.CompletableFuture
        .supplyAsync(() -> 10)
        .thenApply(x -> x / 0)
        .thenApply(x -> x + 1)
        .exceptionally(e -> -1);
System.out.println(f.join());`, choices: ["11", "-1", "0", "It throws ArithmeticException"], answer: 1, explain: "Division by zero completes the second stage exceptionally, the third stage is skipped, and exceptionally replaces the failure with -1." },
      { q: "A cache does if (map.get(k) == null) map.put(k, load(k)) on a ConcurrentHashMap. What can go wrong?", choices: ["Nothing; ConcurrentHashMap makes it safe", "ConcurrentModificationException", "Two threads can both load the same key", "A deadlock"], answer: 2, explain: "Each call is atomic, but the check and the act are separate. Use computeIfAbsent to make them one atomic step." },
      { q: "Your service handles 50,000 concurrent requests that each wait on HTTP calls. What is the best fit on Java 21?", choices: ["A fixed pool of 50,000 platform threads", "Parallel streams", "A virtual thread per request", "A single thread with busy waiting"], answer: 2, explain: "Virtual threads make thread-per-request cheap for I/O-bound work. 50,000 platform threads would need gigabytes of stack, and parallel streams use a small shared pool." },
    ],
  },

  /* ------------------------------------------------------------------ 10 */
  {
    id: "jvm-internals", title: "Inside the JVM: memory, garbage collection, class initialisation and the JIT",
    lead: "Look under the hood of HotSpot: the runtime data areas, how generational garbage collectors like G1 and ZGC reclaim memory, the exact order in which classes and objects are initialised, how the tiered JIT and escape analysis make code fast, and how to observe it all with JFR.",
    body: `<p>Most Java bugs and performance problems that look mysterious stop being mysterious once you know what the JVM is doing. An <code>OutOfMemoryError</code> names a specific memory area. A latency spike lines up with a garbage collection pause in the GC log. A <code>NullPointerException</code> inside a constructor comes from the initialisation order rules. A benchmark that gets faster after a few seconds is the JIT compiler at work. This chapter describes <b>HotSpot</b>, the JVM in OpenJDK and in almost every JDK distribution (Oracle, Temurin, Corretto, Zulu and others). The behaviour below is HotSpot's; the Java specifications deliberately leave much of it to the implementation.</p>`,
    sections: [
      { t: "Runtime data areas: heap, stacks, metaspace and the code cache",
        body: `<p>The JVM specification defines several <b>runtime data areas</b>. The <b>heap</b> is shared by all threads and holds every object and array; the garbage collector manages it, and <code>-Xmx</code> caps it. Each thread has its own <b>JVM stack</b> of frames, one per active method call, holding local variables, the operand stack used by bytecode, and a reference back to the class's constant pool; <code>-Xss</code> sets its size, and running out throws <code>StackOverflowError</code>. Each thread also has a <b>program counter</b>. Class metadata (the parsed class structures, method bytecode, constant pools) lives in <b>metaspace</b>, which since Java 8 is native memory outside the heap that grows as classes are loaded. JIT-compiled machine code lives in the <b>code cache</b>. Each area has its own <code>OutOfMemoryError</code> message, which tells you where to look.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 560 210" role="img" aria-label="JVM runtime data areas">
<rect x="20" y="20" width="250" height="170" rx="10" class="dg-box"/><text x="145" y="38" class="dg-sub" text-anchor="middle">shared by all threads</text>
<rect x="40" y="52" width="210" height="50" rx="6" class="dg-box alt"/><text x="145" y="70" class="dg-text" text-anchor="middle" dominant-baseline="middle">heap (GC managed)</text><text x="145" y="89" class="dg-sub" text-anchor="middle" dominant-baseline="middle">objects, arrays: -Xmx</text>
<rect x="40" y="110" width="100" height="66" rx="6" class="dg-box vio"/><text x="90" y="134" class="dg-text" text-anchor="middle" dominant-baseline="middle">metaspace</text><text x="90" y="154" class="dg-sub" text-anchor="middle" dominant-baseline="middle">class metadata</text>
<rect x="150" y="110" width="100" height="66" rx="6" class="dg-box vio"/><text x="200" y="134" class="dg-text" text-anchor="middle" dominant-baseline="middle">code cache</text><text x="200" y="154" class="dg-sub" text-anchor="middle" dominant-baseline="middle">JIT machine code</text>
<rect x="290" y="20" width="250" height="170" rx="10" class="dg-box"/><text x="415" y="38" class="dg-sub" text-anchor="middle">per thread</text>
<rect x="310" y="52" width="210" height="80" rx="6" class="dg-box acc"/><text x="415" y="72" class="dg-text" text-anchor="middle" dominant-baseline="middle">JVM stack: frames</text><text x="415" y="92" class="dg-sub" text-anchor="middle" dominant-baseline="middle">locals, operand stack</text><text x="415" y="112" class="dg-sub" text-anchor="middle" dominant-baseline="middle">size: -Xss</text>
<rect x="310" y="142" width="100" height="34" rx="6" class="dg-box hi"/><text x="360" y="159" class="dg-sub" text-anchor="middle" dominant-baseline="middle">PC register</text>
<rect x="420" y="142" width="100" height="34" rx="6" class="dg-box hi"/><text x="470" y="159" class="dg-sub" text-anchor="middle" dominant-baseline="middle">native stack</text>
</svg>`),
        caption: "Objects live on the shared heap; each thread's frames live on its own stack; classes and compiled code live in native memory.",
        code: { title: "Example", java: R`
import java.lang.management.ManagementFactory;
import java.lang.management.MemoryPoolMXBean;
import java.lang.management.MemoryType;

public class Main {
    static int depth = 0;
    static void recurse() { depth++; recurse(); }     // each call pushes one frame

    public static void main(String[] args) {
        boolean heap = false, metaspace = false, codeCache = false;
        for (MemoryPoolMXBean pool : ManagementFactory.getMemoryPoolMXBeans()) {
            if (pool.getType() == MemoryType.HEAP) heap = true;
            if (pool.getName().equals("Metaspace")) metaspace = true;
            if (pool.getName().startsWith("CodeHeap") || pool.getName().equals("Code Cache")) codeCache = true;
        }
        System.out.println("heap pools: " + heap + ", Metaspace: " + metaspace + ", code cache: " + codeCache);

        Runtime rt = Runtime.getRuntime();
        System.out.println("max heap is bounded: " + (rt.maxMemory() < Long.MAX_VALUE));

        try {
            recurse();
        } catch (StackOverflowError e) {
            System.out.println("thread stack held more than 1000 frames: " + (depth > 1000));
        }
        System.out.println("String loaded by the bootstrap loader: " + (String.class.getClassLoader() == null));
        System.out.println("Main loaded by a Java class loader: " + (Main.class.getClassLoader() != null));
    }
}` },
        output: R`
heap pools: true, Metaspace: true, code cache: true
max heap is bounded: true
thread stack held more than 1000 frames: true
String loaded by the bootstrap loader: true
Main loaded by a Java class loader: true`,
        works: `<p>The memory pool beans expose the JVM's real areas. Their exact names depend on the collector (with G1 you see "G1 Eden Space", "G1 Survivor Space" and "G1 Old Gen"), but every HotSpot JVM has heap pools, Metaspace and the code cache. The recursion fills the main thread's stack until the JVM refuses another frame, which it reports as an <code>Error</code> you can (but rarely should) catch.</p>`,
        steps: [
          "When the JVM starts, it reserves address space for the heap (sized from <code>-Xmx</code>, or by default a quarter of physical or container memory), sets up metaspace and the code cache, and creates the main thread with its stack.",
          "Each method call pushes a frame whose size javac already computed: <code>max_locals</code> and <code>max_stack</code> are stored in the method's <code>Code</code> attribute.",
          "When a new frame would not fit in the remaining stack, the JVM detects it with a guard page at the end of the stack and throws <code>StackOverflowError</code> in that thread.",
          "<code>new</code> allocates in the heap, usually by bumping a pointer in the thread's private TLAB (thread-local allocation buffer), so allocation is a few instructions without locking.",
          "Loading a class parses its bytes into metaspace structures; classes loaded by the bootstrap loader report <code>null</code> as their class loader.",
        ],
        breaks: { t: "An allocation larger than the VM allows", lang: "java", code: R`
public class Main {
    public static void main(String[] args) {
        int[] tokenIds = new int[Integer.MAX_VALUE];   // 2^31 - 1 ints: 8 GB
        System.out.println(tokenIds.length);
    }
}`, error: R`
Exception in thread "main" java.lang.OutOfMemoryError: Requested array size exceeds VM limit`,
          why: `<p>HotSpot caps array length slightly below <code>Integer.MAX_VALUE</code> (the object header needs room too), so this request fails before the GC is even consulted. A request that is legal but larger than the free heap fails with a different message, <code>Java heap space</code>. Running out of metaspace says <code>Metaspace</code>, and failing to create a native thread says <code>unable to create native thread</code>. Read the message to know which area ran out.</p>`,
          fix: R`
import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        // Process data in fixed-size chunks instead of one giant array.
        final int chunkSize = 1 << 20;                    // about one million ids per chunk
        List<int[]> chunks = new ArrayList<>();
        for (int i = 0; i < 4; i++) chunks.add(new int[chunkSize]);
        System.out.println("chunks: " + chunks.size() + ", ids: " + (long) chunks.size() * chunkSize);
    }
}` } },

      { t: "Garbage collection: reachability, generations, G1 and ZGC",
        body: `<p>The garbage collector frees objects that are no longer <b>reachable</b>: not reachable by following references from <b>GC roots</b>, which are local variables in live stack frames, static fields of loaded classes, JNI references and a few others. It is not reference counting, so cycles of objects that reference each other are collected as soon as nothing outside reaches them. A <b>memory leak</b> in Java is therefore an object that is still reachable but no longer needed, typically through a static collection, a cache with no eviction, or a listener that was never removed.</p>
<p>HotSpot's collectors are <b>generational</b>, based on the <b>weak generational hypothesis</b>: most objects die young. New objects go in a young generation that is collected often and cheaply by copying the few survivors out; objects that survive several collections are promoted to the old generation. <b>G1</b> (the default since Java 9) divides the heap into equal-sized regions, collects the young regions in short stop-the-world pauses, marks the old generation concurrently, and then evacuates the old regions with the most garbage first, aiming at a pause-time goal (<code>-XX:MaxGCPauseMillis</code>, 200 ms by default). <b>ZGC</b> does almost all of its work, including moving objects, concurrently with the application, using load barriers and coloured pointers, and keeps pauses typically well under a millisecond regardless of heap size. Generational ZGC arrived in Java 21 (enable with <code>-XX:+UseZGC -XX:+ZGenerational</code>) and is the only ZGC mode since Java 24.</p>`,
        syntax: R`
java -Xms4g -Xmx4g -jar app.jar                   # fixed heap: no resizing pauses
java -XX:MaxRAMPercentage=75 -jar app.jar         # in containers: heap as % of the memory limit
java -XX:+UseG1GC -XX:MaxGCPauseMillis=100 ...    # G1 (default) with a tighter pause goal
java -XX:+UseZGC -XX:+ZGenerational ...           # Java 21: generational ZGC for low latency
java -XX:+UseParallelGC ...                       # throughput-oriented batch jobs
java -Xlog:gc*:file=gc.log:time,uptime ...        # unified GC logging
java -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps ...
jcmd <pid> GC.heap_info        jcmd <pid> GC.class_histogram`, lang: "sh",
        code: { title: "Example", java: R`
import java.lang.ref.WeakReference;

public class Main {
    static final class Node {
        Node next;
        final byte[] payload = new byte[1_000_000];
    }

    public static void main(String[] args) {
        Node a = new Node();
        Node b = new Node();
        a.next = b;
        b.next = a;                                    // a reference cycle
        WeakReference<Node> watchA = new WeakReference<>(a);
        WeakReference<Node> watchB = new WeakReference<>(b);

        System.gc();
        System.out.println("while referenced from main: collected = " + (watchA.get() == null));

        a = null;
        b = null;                                      // the cycle is now unreachable from any root
        System.gc();                                   // a request; with G1's default settings it runs a full collection
        System.out.println("after dropping the roots: collected = " + (watchA.get() == null && watchB.get() == null));
    }
}` },
        output: R`
while referenced from main: collected = false
after dropping the roots: collected = true`,
        works: `<p>While the local variables <code>a</code> and <code>b</code> reference the nodes, the nodes are reachable from a GC root (the main thread's frame) and survive. Once both locals are null, the two nodes still point at each other, but nothing reachable points at them, so the collector reclaims both. A <code>WeakReference</code> does not keep its target alive, so it lets the program observe the collection.</p>`,
        steps: [
          "A collection starts by finding the roots: references in thread stacks and registers, static fields, JNI handles and similar.",
          "The marking phase follows references from the roots and marks every object it reaches. Objects it never reaches are garbage, cycles included.",
          "In a young collection, G1 copies live objects from Eden regions into survivor regions (or promotes them to old regions after they survive enough cycles) and then reuses the Eden regions wholesale. The cost is proportional to the live objects, not the garbage.",
          "To avoid scanning the whole old generation in a young collection, the JVM tracks old-to-young references with card tables and remembered sets, updated by write barriers the JIT inserts after reference stores.",
          "Weak references whose targets were not strongly reachable are cleared during the collection, which is why <code>watchA.get()</code> returns <code>null</code> afterwards.",
        ],
        breaks: { t: "A static registry keeps objects alive", lang: "java", code: R`
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;

public class Main {
    static final List<Object> activeSessions = new ArrayList<>();   // a GC root via a static field

    public static void main(String[] args) {
        Object session = new byte[10_000_000];
        activeSessions.add(session);                 // registered ...
        WeakReference<Object> watch = new WeakReference<>(session);
        session = null;                              // ... and "finished", but never removed
        System.gc();
        System.out.println("session collected: " + (watch.get() == null));
    }
}`, error: R`
session collected: false`,
          why: `<p>Setting the local to <code>null</code> removes one path, but the static list is another path from a GC root (step 1), so the marking phase still reaches the array and it survives. Repeat this for every request and the old generation fills until the JVM throws <code>OutOfMemoryError: Java heap space</code>. A heap dump (<code>-XX:+HeapDumpOnOutOfMemoryError</code>) analysed with a tool such as Eclipse MAT shows the path from the static field to the retained objects.</p>`,
          fix: R`
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.List;

public class Main {
    static final List<Object> activeSessions = new ArrayList<>();

    public static void main(String[] args) {
        Object session = new byte[10_000_000];
        activeSessions.add(session);
        WeakReference<Object> watch = new WeakReference<>(session);
        try {
            // ... handle the request ...
        } finally {
            activeSessions.remove(session);          // unregister when the session ends
        }
        session = null;
        System.gc();
        System.out.println("session collected: " + (watch.get() == null));
    }
}` },
        warn: "<code>System.gc()</code> is only a request. It is ignored with <code>-XX:+DisableExplicitGC</code> and behaves differently under different collectors. Use it in demonstrations and diagnostics, never in production code to manage memory." },

      { t: "Class and object initialisation order",
        body: `<p>Initialisation follows exact rules. A class is initialised on its first <b>active use</b> (creating an instance, calling a static method, reading a non-constant static field), and its superclass is initialised first. Class initialisation runs static field initialisers and <code>static</code> blocks in textual order, once. Creating an object then runs, for each class from the top of the hierarchy down: the superclass constructor first, then this class's instance field initialisers and instance initialiser blocks in textual order, then the rest of this class's constructor body. Until a field's initialiser has run, the field holds its default value (<code>0</code>, <code>false</code> or <code>null</code>), and that is visible to any code that runs earlier.</p>`,
        code: { title: "Example", java: R`
public class Main {
    static class Base {
        static { System.out.println("1. Base static init"); }
        private final String baseField = log("3. Base field initialiser");
        Base() { System.out.println("4. Base constructor body"); }
    }

    static class Service extends Base {
        static { System.out.println("2. Service static init"); }
        private final String field = log("5. Service field initialiser");
        Service() {
            super();                                    // implicit if omitted: always runs first
            System.out.println("6. Service constructor body");
        }
    }

    static String log(String message) {
        System.out.println(message);
        return message;
    }

    public static void main(String[] args) {
        System.out.println("first instance:");
        new Service();
        System.out.println("second instance:");
        new Service();                                  // static init does not run again
    }
}` },
        output: R`
first instance:
1. Base static init
2. Service static init
3. Base field initialiser
4. Base constructor body
5. Service field initialiser
6. Service constructor body
second instance:
3. Base field initialiser
4. Base constructor body
5. Service field initialiser
6. Service constructor body`,
        works: `<p><code>new Service()</code> is the first active use of <code>Service</code>, which requires <code>Base</code> to be initialised first, so both static blocks run, parent first. Then the object is built from the top down. The second <code>new</code> skips class initialisation because each class is initialised at most once per class loader.</p>`,
        steps: [
          "The <code>new Service</code> bytecode triggers class initialisation if needed: the JVM initialises <code>Base</code> (running its <code>&lt;clinit&gt;</code> method), then <code>Service</code>, under an initialisation lock so that only one thread does it.",
          "The JVM allocates the object and zeroes all its fields, then calls <code>Service.&lt;init&gt;</code>, the constructor compiled into a method.",
          "javac put the call to <code>super()</code> first in <code>&lt;init&gt;</code>, followed by the field initialisers and instance blocks copied in textual order, followed by the rest of the constructor body.",
          "<code>Base.&lt;init&gt;</code> does the same for <code>Base</code> (calling <code>Object.&lt;init&gt;</code> first), so the order is: Base fields, Base body, then Service fields, Service body.",
        ],
        breaks: { t: "Calling an overridable method from a constructor", lang: "java", code: R`
public class Main {
    static class BaseClient {
        BaseClient() {
            System.out.println("connecting with " + endpoint());   // virtual call from a constructor
        }
        String endpoint() { return "default"; }
    }

    static class InferenceClient extends BaseClient {
        private final String host;
        InferenceClient(String host) {
            super();
            this.host = host;
        }
        @Override String endpoint() { return host.toLowerCase() + "/v1/generate"; }
    }

    public static void main(String[] args) {
        new InferenceClient("API.EXAMPLE.COM");
    }
}`, error: R`
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "String.toLowerCase()" because "this.host" is null`,
          why: `<p>The base constructor runs before any of the subclass's fields are assigned (steps 3 and 4), but the call to <code>endpoint()</code> is dispatched dynamically to the subclass override. That override reads <code>host</code>, which still holds its default value <code>null</code>. A <code>final</code> field gives no protection: it can be observed before its assignment.</p>`,
          fix: R`
public class Main {
    static class BaseClient {
        private final String endpoint;
        BaseClient(String endpoint) {               // pass data up instead of calling down
            this.endpoint = endpoint;
            System.out.println("connecting with " + endpoint);
        }
    }

    static class InferenceClient extends BaseClient {
        InferenceClient(String host) {
            super(host.toLowerCase() + "/v1/generate");
        }
    }

    public static void main(String[] args) {
        new InferenceClient("API.EXAMPLE.COM");
    }
}` },
        tip: "Java 25 finalised flexible constructor bodies (JEP 513): statements that do not use <code>this</code> may appear before <code>super(...)</code>, so a subclass can validate or compute arguments, and even assign its own fields, before the superclass constructor runs. On Java 21, compute arguments in a static helper method instead." },

      { t: "The JIT: interpreter, C1, C2 and escape analysis",
        body: `<p>HotSpot starts by <b>interpreting</b> bytecode, while counting how often each method is called and how often each loop iterates. Hot methods are compiled to machine code by the <b>tiered</b> compilation pipeline: first by <b>C1</b>, a fast compiler that also inserts profiling code (which types appear at each call site, which branches are taken), and then, if the method stays hot, by <b>C2</b>, an optimising compiler that uses that profile. C2 inlines aggressively, turns virtual calls with a single observed receiver type into direct calls, removes bounds checks it can prove unnecessary, unrolls and vectorises loops, and performs <b>escape analysis</b>: if an object never escapes the compiled code, its fields can live in registers and the allocation disappears (scalar replacement). Optimisations based on assumptions are <b>speculative</b>; if an assumption is broken (a new subclass is loaded, a never-taken branch is taken) the JVM <b>deoptimises</b> back to the interpreter and recompiles later. Long-running loops are switched to compiled code mid-execution by <b>on-stack replacement</b> (OSR).</p>`,
        code: { title: "Example", java: R`
import java.lang.management.ManagementFactory;

public class Main {
    record Point(int x, int y) {}

    static long sumPoints(int n) {
        long sum = 0;
        for (int i = 0; i < n; i++) {
            Point p = new Point(i, i + 1);     // never escapes this method
            sum += p.x() + p.y();
        }
        return sum;
    }

    public static void main(String[] args) {
        var threads = (com.sun.management.ThreadMXBean) ManagementFactory.getThreadMXBean();
        long me = Thread.currentThread().threadId();
        long[] allocatedKb = new long[5];
        for (int round = 0; round < 5; round++) {
            long before = threads.getThreadAllocatedBytes(me);
            long result = sumPoints(5_000_000);
            allocatedKb[round] = (threads.getThreadAllocatedBytes(me) - before) / 1024;
            if (round == 0) System.out.println("result " + result);
        }
        System.out.println("compiler: " + ManagementFactory.getCompilationMXBean().getName());
        System.out.println("first round allocated more than 1 MB: " + (allocatedKb[0] > 1024));
        System.out.println("last round allocated less than 1 MB: " + (allocatedKb[4] < 1024));
    }
}` },
        output: R`
result 25000000000000
compiler: HotSpot 64-Bit Tiered Compilers
first round allocated more than 1 MB: true
last round allocated less than 1 MB: true`,
        works: `<p>The first round runs partly in the interpreter and C1-compiled code, where every <code>new Point</code> really allocates 16 bytes or more on the heap: megabytes in total. By the last round C2 has compiled <code>sumPoints</code>, proved that each <code>Point</code> never leaves the loop body, replaced the object with two plain <code>int</code> values in registers, and the allocations are gone. The result is identical; only the cost changed.</p>`,
        steps: [
          "The interpreter executes the bytecode and increments per-method invocation and loop back-edge counters.",
          "When the counters cross a threshold, the method is queued for C1 compilation (tier 3, with profiling). The long loop triggers an OSR compilation so the running call switches to compiled code.",
          "The profiled code records type and branch statistics; when the method gets hot enough, C2 (tier 4) compiles it using that profile.",
          "C2 inlines the record's constructor and accessors, sees that <code>p</code> is not stored anywhere, passed anywhere or returned, and scalar-replaces it, so no heap allocation remains.",
          "If an assumption C2 relied on later becomes false, the compiled code is invalidated and execution falls back to the interpreter (deoptimisation).",
        ],
        breaks: { t: "The JIT drops stack traces for hot exceptions", lang: "java", code: R`
public class Main {
    static int length(String s) { return s.length(); }

    public static void main(String[] args) {
        int withoutTrace = 0;
        String firstMessage = null, lastMessage = "unset";
        for (int i = 0; i < 300_000; i++) {
            try {
                length(null);
            } catch (NullPointerException e) {
                if (firstMessage == null) firstMessage = e.getMessage();
                lastMessage = e.getMessage();
                if (e.getStackTrace().length == 0) withoutTrace++;
            }
        }
        System.out.println("first message: " + firstMessage);
        System.out.println("last message: " + lastMessage);
        System.out.println("some exceptions lost their stack trace: " + (withoutTrace > 0));
    }
}`, error: R`
first message: Cannot invoke "String.length()" because "<parameter1>" is null
last message: null
some exceptions lost their stack trace: true`,
          why: `<p>Once C2 compiles a hot path that keeps throwing an implicit exception (a null dereference, an array index or arithmetic failure), HotSpot's <code>OmitStackTraceInFastThrow</code> optimisation, on by default, replaces the freshly built exception with a preallocated one that has no message and no stack trace (step 3 onwards). In production this shows up as a log full of bare <code>java.lang.NullPointerException</code> lines with no location. The first occurrences, from before compilation, still have full traces, so search older log lines, or run with <code>-XX:-OmitStackTraceInFastThrow</code>.</p>`,
          fix: R`
import java.util.Objects;

public class Main {
    static int length(String s) {
        Objects.requireNonNull(s, "prompt must not be null");   // an explicit throw: always a full exception
        return s.length();
    }

    public static void main(String[] args) {
        int withoutTrace = 0;
        String lastMessage = "unset";
        for (int i = 0; i < 300_000; i++) {
            try {
                length(null);
            } catch (NullPointerException e) {
                lastMessage = e.getMessage();
                if (e.getStackTrace().length == 0) withoutTrace++;
            }
        }
        System.out.println("last message: " + lastMessage);
        System.out.println("some exceptions lost their stack trace: " + (withoutTrace > 0));
    }
}` },
        fact: "The name HotSpot comes from the VM's original strategy: profile the running program and spend compilation effort only on the hot spots where it spends its time, leaving the rest interpreted." },

      { t: "Observing the JVM: JFR, jcmd and the tools in the JDK",
        body: `<p><b>JDK Flight Recorder</b> (JFR) is an event recorder built into HotSpot, open-sourced in JDK 11, with overhead low enough (around 1 percent with the default settings) to leave on in production. It records GC pauses, allocation samples, lock contention, thread parking, I/O, exceptions, method profiling samples, virtual thread pinning and hundreds of other events into a binary <code>.jfr</code> file, which you open in JDK Mission Control or read with the <code>jfr</code> tool. Applications can define their own events by extending <code>jdk.jfr.Event</code>, so business operations appear on the same timeline as GC pauses. <code>jcmd</code> talks to a running JVM: start and dump recordings, print a thread dump, a class histogram or the effective flags.</p>`,
        syntax: R`
java -XX:StartFlightRecording=duration=60s,filename=rec.jfr -jar app.jar
jcmd <pid> JFR.start name=prod settings=profile
jcmd <pid> JFR.dump name=prod filename=prod.jfr
jfr print --events jdk.GarbageCollection rec.jfr
jfr summary rec.jfr
jcmd <pid> Thread.print           # thread dump
jcmd <pid> VM.flags               # flags in effect, including ergonomic defaults
java -XX:+PrintFlagsFinal -version | grep MaxHeapSize`, lang: "sh",
        code: { title: "Example", java: R`
import java.nio.file.Files;
import java.nio.file.Path;
import jdk.jfr.Event;
import jdk.jfr.Label;
import jdk.jfr.Name;
import jdk.jfr.Recording;
import jdk.jfr.consumer.RecordedEvent;
import jdk.jfr.consumer.RecordingFile;

public class Main {
    @Name("atlas.Inference")
    @Label("Inference call")
    static class InferenceEvent extends Event {
        @Label("Model") String model;
        @Label("Tokens") int tokens;
    }

    public static void main(String[] args) throws Exception {
        Path file = Files.createTempFile("atlas", ".jfr");
        try (Recording recording = new Recording()) {
            recording.enable("atlas.Inference");
            recording.start();
            for (String model : new String[] {"small", "large"}) {
                InferenceEvent event = new InferenceEvent();
                event.begin();                          // start timing
                event.model = model;
                event.tokens = model.equals("small") ? 120 : 480;
                event.commit();                         // end timing and write the event
            }
            recording.stop();
            recording.dump(file);
        }
        for (RecordedEvent e : RecordingFile.readAllEvents(file)) {
            System.out.println(e.getEventType().getName() + " model=" + e.getString("model") + " tokens=" + e.getInt("tokens"));
        }
        Files.delete(file);
    }
}` },
        output: R`
atlas.Inference model=small tokens=120
atlas.Inference model=large tokens=480`,
        works: `<p>The recording enables only the custom event type, captures two events, and writes them to a file that the program then parses back with the consumer API. In production you would leave a continuous recording running and dump it when something goes wrong, then look at your inference events alongside GC pauses and lock contention on the same timeline.</p>`,
        steps: [
          "Event classes are instrumented when they are loaded: JFR adds code to <code>begin</code>, <code>end</code> and <code>commit</code> so that a disabled event costs almost nothing.",
          "<code>commit()</code> checks whether the event type is enabled (and over any duration threshold), then writes the fields, the start time and the duration into a thread-local buffer.",
          "Buffers are flushed to global memory and then to disk in chunks, without blocking the application thread.",
          "<code>dump</code> writes the recorded chunks to a <code>.jfr</code> file, a self-describing binary format that includes the metadata for every event type.",
        ],
        breaks: { t: "Forgetting to commit the event", lang: "java", code: R`
import java.nio.file.Files;
import java.nio.file.Path;
import jdk.jfr.Event;
import jdk.jfr.Name;
import jdk.jfr.Recording;
import jdk.jfr.consumer.RecordingFile;

public class Main {
    @Name("atlas.Inference")
    static class InferenceEvent extends Event {
        String model;
    }

    public static void main(String[] args) throws Exception {
        Path file = Files.createTempFile("atlas", ".jfr");
        try (Recording recording = new Recording()) {
            recording.enable("atlas.Inference");
            recording.start();
            InferenceEvent event = new InferenceEvent();
            event.begin();
            event.model = "small";
            event.end();                    // stops the clock, but writes nothing
            recording.stop();
            recording.dump(file);
        }
        System.out.println("events recorded: " + RecordingFile.readAllEvents(file).size());
        Files.delete(file);
    }
}`, error: R`
events recorded: 0`,
          why: `<p><code>end()</code> only records the end time. Writing the event into the buffer happens in <code>commit()</code> (step 2), which was never called, so the recording contains nothing. No error is reported, because constructing an event and not committing it is legal and cheap by design.</p>`,
          fix: R`
import java.nio.file.Files;
import java.nio.file.Path;
import jdk.jfr.Event;
import jdk.jfr.Name;
import jdk.jfr.Recording;
import jdk.jfr.consumer.RecordingFile;

public class Main {
    @Name("atlas.Inference")
    static class InferenceEvent extends Event {
        String model;
    }

    public static void main(String[] args) throws Exception {
        Path file = Files.createTempFile("atlas", ".jfr");
        try (Recording recording = new Recording()) {
            recording.enable("atlas.Inference");
            recording.start();
            InferenceEvent event = new InferenceEvent();
            event.begin();
            event.model = "small";
            event.commit();                 // commit() ends timing if needed and writes the event
            recording.stop();
            recording.dump(file);
        }
        System.out.println("events recorded: " + RecordingFile.readAllEvents(file).size());
        Files.delete(file);
    }
}` } },
    ],
    scenario: `<p>An embedding service on Kubernetes was restarted every few hours with exit code 137, the kernel killing the container for exceeding its memory limit. The team had set <code>-Xmx</code> equal to the container limit, forgetting that metaspace, the code cache, thread stacks, direct buffers and the GC's own structures live outside the heap. They switched to <code>-XX:MaxRAMPercentage=75</code> to leave headroom. Then p99 latency showed periodic 400 ms spikes; the GC log revealed G1 mixed collections struggling with a cache of large tensors. A heap dump showed that cache was an unbounded static map: a leak. Bounding the cache fixed the growth, and moving to generational ZGC brought the remaining pauses under a millisecond. A continuous JFR recording, with custom events around each inference call, now lets them line up slow requests with GC, lock contention and pinning events after the fact.</p>`,
    pitfalls: [
      "Setting <code>-Xmx</code> equal to the container memory limit: the JVM also needs native memory for metaspace, code cache, thread stacks and GC structures.",
      "Assuming Java cannot leak memory: unbounded static collections, caches and listeners keep objects reachable forever.",
      "Calling overridable methods from constructors, which can observe subclass fields before they are initialised.",
      "Benchmarking without warm-up, measuring the interpreter instead of the JIT-compiled code; use JMH for microbenchmarks.",
      "Calling <code>System.gc()</code> in production code, or tuning GC flags before reading a GC log.",
      "Ignoring bare <code>NullPointerException</code> log lines without stack traces; they come from <code>OmitStackTraceInFastThrow</code>, and the first occurrences have the full trace.",
    ],
    why: [
      ["Why are young-generation collections cheap?", "They copy only the surviving objects and then reuse the whole young space. Since most objects die young, the work is proportional to a small live set, not to the amount of garbage."],
      ["Why does Java code often get faster after it has run for a while?", "The tiered JIT compiles hot methods with C1 and then C2, using profiling data gathered while running to inline, devirtualise and remove allocations, which an ahead-of-time compiler without that profile cannot do as well."],
      ["Why can a final field be seen as null?", "Field initialisers and constructor assignments run after the superclass constructor. Code that runs earlier, such as an overridden method called from the superclass constructor, sees the zeroed default value."],
    ],
    recall: [
      ["What lives in metaspace?", "Class metadata: class structures, method bytecode and constant pools, in native memory outside the heap."],
      ["What is a GC root?", "A starting point for reachability: local variables in live frames, static fields, JNI references and similar."],
      ["What is the weak generational hypothesis?", "Most objects die young, so collecting a young generation often and cheaply reclaims most garbage."],
      ["What is the default collector since Java 9?", "G1, a region-based, generational collector with a pause-time goal."],
      ["What does escape analysis enable?", "Scalar replacement: objects that never escape compiled code are not allocated on the heap; their fields live in registers."],
      ["How do you record JFR in production?", "Start with -XX:StartFlightRecording or jcmd JFR.start, then dump with jcmd JFR.dump and analyse in JDK Mission Control."],
    ],
    quiz: [
      { q: "What does this print?", lang: "java", code: R`
class Main {
    static class A { A() { show(); } void show() { System.out.println("A"); } }
    static class B extends A {
        int n = 7;
        @Override void show() { System.out.println("B " + n); }
    }
    public static void main(String[] args) { new B(); }
}`, choices: ["A", "B 7", "B 0", "It does not compile"], answer: 2, explain: "A's constructor runs before B's field initialisers. The call to show() is dispatched to B's override, which reads n while it still holds its default value 0." },
      { q: "Two objects reference each other but nothing else references them. What happens at the next full GC?", choices: ["They are never collected because their reference counts are 1", "Both are collected because they are unreachable from GC roots", "Only one is collected", "The JVM throws OutOfMemoryError"], answer: 1, explain: "HotSpot uses tracing from GC roots, not reference counting, so unreachable cycles are garbage." },
      { q: "Which error message tells you the class metadata area is exhausted?", choices: ["OutOfMemoryError: Java heap space", "OutOfMemoryError: Metaspace", "StackOverflowError", "OutOfMemoryError: Requested array size exceeds VM limit"], answer: 1, explain: "Class metadata lives in metaspace, which has its own OutOfMemoryError message." },
      { q: "A log shows thousands of java.lang.NullPointerException lines with no message and no stack trace. What is the most likely reason?", choices: ["The logging library is broken", "The code throws null", "The JIT replaced hot implicit exceptions with a preallocated one (OmitStackTraceInFastThrow)", "The exceptions came from native code"], answer: 2, explain: "After C2 compiles a hot path that keeps throwing an implicit exception, HotSpot reuses a preallocated exception without a stack trace. Look for the earliest occurrences, or disable the optimisation." },
    ],
  },

  /* ------------------------------------------------------------------ 11 */
  {
    id: "io-http-json", title: "I/O, files, HTTP and JSON",
    lead: "Move data in and out of a Java program correctly: paths and files with java.nio.file, bytes versus characters and why charsets matter, the built-in HttpClient, the pitfalls of Java serialisation, and JSON with records and Jackson.",
    body: `<p>Backend and AI services spend much of their time on I/O: reading configuration and documents, calling model APIs over HTTP, and turning objects into JSON and back. The JDK covers most of this without libraries. <code>java.nio.file</code> (since Java 7) replaced the old <code>java.io.File</code> with <code>Path</code> and the <code>Files</code> utility class. <code>java.net.http.HttpClient</code> (since Java 11) supports HTTP/1.1 and HTTP/2, synchronously or asynchronously. The one big gap is JSON, where Jackson is the de facto standard (Spring Boot uses it by default). Throughout, one distinction matters more than any API: <b>bytes</b> are what files and sockets carry, <b>characters</b> are what your program works with, and a <b>charset</b> is the rule that converts between them.</p>`,
    sections: [
      { t: "Paths and files with java.nio.file",
        body: `<p>A <code>Path</code> is an immutable description of a location; creating one touches nothing on disk. <code>Path.of</code> builds one, <code>resolve</code> joins paths, <code>relativize</code> and <code>normalize</code> manipulate them. The static methods of <code>Files</code> do the actual I/O: <code>readString</code>, <code>writeString</code>, <code>readAllLines</code> and <code>lines</code> for text, <code>newBufferedReader</code> and <code>newBufferedWriter</code> for streaming, <code>createDirectories</code>, <code>copy</code>, <code>move</code> (optionally atomic), <code>delete</code>, <code>walk</code> and <code>list</code> for directory trees. Unlike the old <code>File</code> methods that returned <code>false</code>, they throw specific <code>IOException</code> subclasses such as <code>NoSuchFileException</code> and <code>FileAlreadyExistsException</code>. Methods that return a <code>Stream</code> (<code>lines</code>, <code>list</code>, <code>walk</code>) hold an open file handle and must be closed with try-with-resources.</p>`,
        code: { title: "Example", java: R`
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.stream.Stream;

public class Main {
    public static void main(String[] args) throws IOException {
        Path root = Files.createTempDirectory("corpus");
        Path docs = Files.createDirectories(root.resolve("docs/2026"));

        Files.writeString(docs.resolve("a.txt"), "Java\nJVM\n");
        Files.write(docs.resolve("b.txt"), List.of("Spring", "Boot", "Jackson"));

        System.out.println(Files.readAllLines(docs.resolve("b.txt")));
        try (Stream<String> lines = Files.lines(docs.resolve("a.txt"))) {    // lazy, must be closed
            System.out.println("a.txt lines: " + lines.count());
        }

        Path tmp = docs.resolve("c.txt.tmp");
        Files.writeString(tmp, "complete content");
        Files.move(tmp, docs.resolve("c.txt"), StandardCopyOption.ATOMIC_MOVE);   // readers never see half a file

        try (Stream<Path> files = Files.walk(root)) {
            files.filter(Files::isRegularFile)
                 .map(p -> root.relativize(p).toString())
                 .sorted()
                 .forEach(System.out::println);
        }
        System.out.println(Path.of("docs/./2026/../2026/a.txt").normalize());
    }
}` },
        output: R`
[Spring, Boot, Jackson]
a.txt lines: 2
docs/2026/a.txt
docs/2026/b.txt
docs/2026/c.txt
docs/2026/a.txt`,
        works: `<p>Every operation goes through <code>Path</code> objects resolved against a temporary root, so the program never depends on the current working directory. The write-then-atomic-move pattern means a concurrent reader sees either no <code>c.txt</code> or the complete file, never a partially written one. <code>relativize</code> turns absolute paths back into paths relative to the root for stable output.</p>`,
        steps: [
          "<code>Path.of</code> asks the default <code>FileSystem</code> (the operating system's) to parse the string into name elements; nothing is checked on disk.",
          "<code>Files.writeString</code> opens a channel with options CREATE, TRUNCATE_EXISTING and WRITE, encodes the string as UTF-8 and writes the bytes.",
          "<code>Files.move</code> with <code>ATOMIC_MOVE</code> becomes a single <code>rename</code> system call, which POSIX file systems perform atomically within one file system.",
          "<code>Files.walk</code> returns a lazy stream backed by an open directory handle, visiting the tree depth first as the stream is consumed; closing the stream closes the handle.",
          "On failure, the provider translates the OS error code (for example <code>ENOENT</code>) into a specific exception such as <code>NoSuchFileException</code>.",
        ],
        breaks: { t: "A relative path that depends on the working directory", lang: "java", code: R`
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) throws Exception {
        String config = Files.readString(Path.of("missing", "config.yaml"));
        System.out.println(config);
    }
}`, error: R`
Exception in thread "main" java.nio.file.NoSuchFileException: missing/config.yaml`,
          why: `<p>A relative path is resolved against the process's working directory, which is wherever the service was started from: your IDE's project folder on a laptop, <code>/</code> or the container's work directory in production. The file is not there, so the open fails with <code>ENOENT</code> and the provider throws <code>NoSuchFileException</code> (step 5). The exception's message is just the path, which is why logging the absolute path helps.</p>`,
          fix: R`
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) throws Exception {
        // Take the location from configuration, resolve it explicitly, and handle absence on purpose.
        Path base = Path.of(System.getProperty("app.config.dir", System.getProperty("java.io.tmpdir")));
        Path config = base.resolve("atlas-config.yaml").toAbsolutePath();
        String content = Files.exists(config) ? Files.readString(config) : "model: default";
        System.out.println("using config: " + content);
    }
}` } },

      { t: "Bytes, characters and charsets",
        body: `<p>Java has two families of I/O classes. <b>Byte streams</b> (<code>InputStream</code>, <code>OutputStream</code>) move raw bytes and are right for binary data such as images, model weights or protobuf. <b>Character streams</b> (<code>Reader</code>, <code>Writer</code>) move <code>char</code> values and are right for text. The bridge between them is a <b>charset</b>: <code>InputStreamReader</code> decodes bytes to characters and <code>OutputStreamWriter</code> encodes characters to bytes. UTF-8 encodes ASCII in one byte and other characters in two to four bytes; ISO-8859-1 (Latin-1) always uses one byte but covers only 256 characters. Decoding bytes with the wrong charset either fails or silently produces garbage (mojibake). Since Java 18 (JEP 400) the default charset is UTF-8 on every platform, but always naming the charset (<code>StandardCharsets.UTF_8</code>) makes code independent of the JDK version and its settings. Wrap streams in <code>BufferedInputStream</code> or <code>BufferedReader</code> so that each small read does not become a system call.</p>`,
        code: { title: "Example", java: R`
import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

public class Main {
    public static void main(String[] args) throws IOException {
        // Encode console output as UTF-8 too; otherwise it uses the terminal's encoding (stdout.encoding).
        PrintStream out = new PrintStream(System.out, true, StandardCharsets.UTF_8);
        String word = "café";
        byte[] utf8 = word.getBytes(StandardCharsets.UTF_8);
        byte[] latin1 = word.getBytes(StandardCharsets.ISO_8859_1);
        out.println("chars: " + word.length() + ", UTF-8 bytes: " + utf8.length + ", Latin-1 bytes: " + latin1.length);
        out.println("UTF-8 bytes of é: " + Arrays.toString(Arrays.copyOfRange(utf8, 3, 5)));

        out.println("decoded with the right charset: " + new String(utf8, StandardCharsets.UTF_8));
        out.println("decoded as Latin-1 (mojibake): " + new String(utf8, StandardCharsets.ISO_8859_1));

        String body = "line one\nline two: café\n";
        var in = new ByteArrayInputStream(body.getBytes(StandardCharsets.UTF_8));   // stands in for a socket or file
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) out.println("read: " + line);
        }
    }
}` },
        output: R`
chars: 4, UTF-8 bytes: 5, Latin-1 bytes: 4
UTF-8 bytes of é: [-61, -87]
decoded with the right charset: café
decoded as Latin-1 (mojibake): cafÃ©
read: line one
read: line two: café`,
        works: `<p>The four-character string needs five UTF-8 bytes because <code>é</code> (U+00E9) is encoded as the two bytes <code>0xC3 0xA9</code>, which print as -61 and -87 since Java's <code>byte</code> is signed. Decoding those two bytes as Latin-1 maps each byte to its own character, giving <code>Ã</code> and <code>©</code>: the classic mojibake. The reader decodes with the same charset the bytes were written in, so the text round-trips exactly. The console is one more encoding boundary: <code>System.out</code> encodes with the terminal's charset (the <code>stdout.encoding</code> property), so the example wraps it in a UTF-8 <code>PrintStream</code>.</p>`,
        steps: [
          "<code>getBytes(UTF_8)</code> runs a <code>CharsetEncoder</code> over the string's characters; characters U+0080 to U+07FF become two bytes of the form <code>110xxxxx 10xxxxxx</code>.",
          "<code>new String(bytes, charset)</code> runs the matching decoder. Latin-1 decoding cannot fail: every byte value is a valid character, so wrong input silently becomes wrong text.",
          "<code>InputStreamReader</code> pulls bytes from the underlying stream in blocks and decodes them, carrying incomplete multi-byte sequences over to the next block.",
          "<code>BufferedReader</code> keeps a char buffer (8192 characters by default) and scans it for line terminators, so <code>readLine</code> rarely touches the underlying stream.",
        ],
        breaks: { t: "Reading a Latin-1 file as UTF-8", lang: "java", code: R`
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) throws Exception {
        Path legacy = Files.createTempFile("prices", ".csv");
        Files.write(legacy, "café,3.50\n".getBytes(StandardCharsets.ISO_8859_1));   // an export from an old system
        System.out.println(Files.readString(legacy));                               // assumes UTF-8
    }
}`, error: R`
Exception in thread "main" java.nio.charset.MalformedInputException: Input length = 3`,
          why: `<p>In Latin-1, <code>é</code> is the single byte <code>0xE9</code>. In UTF-8, a byte of the form <code>1110xxxx</code> announces a three-byte sequence, but the following bytes (<code>,</code> and <code>3</code>) are not continuation bytes, so the sequence is malformed. <code>Files.readString</code> uses a strict decoder that reports errors instead of replacing them (unlike <code>new String</code>), so the problem surfaces immediately rather than as corrupted text downstream.</p>`,
          fix: R`
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) throws Exception {
        Path legacy = Files.createTempFile("prices", ".csv");
        Files.write(legacy, "café,3.50\n".getBytes(StandardCharsets.ISO_8859_1));
        String text = Files.readString(legacy, StandardCharsets.ISO_8859_1);        // name the real encoding
        Files.writeString(legacy, text, StandardCharsets.UTF_8);                    // and normalise to UTF-8
        System.out.println(Files.readString(legacy).equals(text) ? "converted to UTF-8" : "mismatch");
    }
}` },
        fact: "Java's <code>char</code> is a 16-bit UTF-16 code unit, a choice made when Unicode fitted in 16 bits. Characters outside the Basic Multilingual Plane, such as most emoji, take two <code>char</code> values (a surrogate pair), so <code>\"😀\".length()</code> is 2 while <code>codePointCount</code> is 1." },

      { t: "The built-in HttpClient",
        body: `<p><code>java.net.http.HttpClient</code> is the JDK's HTTP client since Java 11. You build one client and reuse it: it holds a connection pool, an executor and HTTP/2 sessions, and it is thread-safe. Requests are immutable and built with <code>HttpRequest.newBuilder</code>; <code>send</code> blocks and returns an <code>HttpResponse</code>, while <code>sendAsync</code> returns a <code>CompletableFuture</code>. <b>Body publishers</b> provide the request body (<code>ofString</code>, <code>ofByteArray</code>, <code>ofFile</code>) and <b>body handlers</b> decide how to consume the response (<code>ofString</code>, <code>ofLines</code> for streaming tokens, <code>ofInputStream</code>, <code>ofFile</code>). Set a connect timeout on the client and a request timeout per request: by default there are none. Since Java 21 the client is <code>AutoCloseable</code>. On virtual threads, the blocking <code>send</code> is the simplest choice.</p>`,
        code: { title: "Example", java: R`
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

public class Main {
    public static void main(String[] args) throws Exception {
        // A tiny local server stands in for a model API, so the example needs no network.
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/generate", exchange -> {
            String prompt = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            byte[] reply = ("{\"completion\":\"echo of " + prompt.length() + " bytes\"}").getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, reply.length);
            try (var out = exchange.getResponseBody()) { out.write(reply); }
        });
        server.start();

        try (HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(2))
                .build()) {
            URI uri = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/v1/generate");
            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(5))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("{\"prompt\":\"hi\"}"))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            System.out.println(response.statusCode() + " " + response.headers().firstValue("content-type").orElse("none"));
            System.out.println(response.body());

            String async = client.sendAsync(request, HttpResponse.BodyHandlers.ofString())
                    .thenApply(HttpResponse::body)
                    .join();
            System.out.println("async: " + async);
        } finally {
            server.stop(0);
        }
    }
}` },
        output: R`
200 application/json
{"completion":"echo of 15 bytes"}
async: {"completion":"echo of 15 bytes"}`,
        works: `<p>The client sends a POST with a JSON body to the local server, which reads all 15 bytes of the body and answers with JSON. The same immutable request is sent twice, once blocking and once asynchronously. Header names are case-insensitive in HTTP, so <code>firstValue("content-type")</code> finds the <code>Content-Type</code> header.</p>`,
        steps: [
          "<code>HttpClient.newBuilder().build()</code> creates a client with a selector thread for non-blocking socket I/O and a connection pool.",
          "<code>send</code> takes or opens a TCP connection to the host and port (with the connect timeout), writes the request line, headers and the published body.",
          "The response headers are parsed into an <code>HttpResponse</code>, and the body handler is given the status and headers to decide how to consume the body bytes.",
          "<code>BodyHandlers.ofString</code> decodes the body using the charset from the <code>Content-Type</code> header, or UTF-8 if none is given.",
          "<code>sendAsync</code> does the same steps without blocking the caller and completes the returned <code>CompletableFuture</code> with the response.",
        ],
        breaks: { t: "Treating every response as success", lang: "java", code: R`
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;

public class Main {
    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/generate", exchange -> {
            byte[] reply = "{\"error\":\"model overloaded\"}".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(503, reply.length);
            try (var out = exchange.getResponseBody()) { out.write(reply); }
        });
        server.start();
        try (HttpClient client = HttpClient.newHttpClient()) {
            URI uri = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/v1/generate");
            String completion = client.send(HttpRequest.newBuilder(uri).GET().build(),
                    HttpResponse.BodyHandlers.ofString()).body();
            System.out.println("answer for the user: " + completion);
        } finally {
            server.stop(0);
        }
    }
}`, error: R`
answer for the user: {"error":"model overloaded"}`,
          why: `<p>The JDK client does not throw on 4xx or 5xx statuses: an HTTP error is still a valid HTTP response, so the body handler consumes it (step 3) and <code>send</code> returns normally. Only transport failures (connection refused, timeouts) throw. Code that reads <code>body()</code> without checking <code>statusCode()</code> passes error payloads on as if they were answers.</p>`,
          fix: R`
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;

public class Main {
    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/generate", exchange -> {
            byte[] reply = "{\"error\":\"model overloaded\"}".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(503, reply.length);
            try (var out = exchange.getResponseBody()) { out.write(reply); }
        });
        server.start();
        try (HttpClient client = HttpClient.newHttpClient()) {
            URI uri = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/v1/generate");
            HttpResponse<String> response = client.send(HttpRequest.newBuilder(uri).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) {
                System.out.println("upstream failed with " + response.statusCode() + ", retry later or fall back");
            } else {
                System.out.println("answer for the user: " + response.body());
            }
        } finally {
            server.stop(0);
        }
    }
}` } },

      { t: "Java serialisation and why to avoid it",
        body: `<p>Built-in <b>serialisation</b> (<code>ObjectOutputStream</code>, <code>ObjectInputStream</code>) writes a graph of objects that implement <code>Serializable</code> to bytes and rebuilds it later. Fields marked <code>transient</code> are skipped. A class's <code>serialVersionUID</code> must match between writer and reader, or reading fails with <code>InvalidClassException</code>. Records are serialised through their canonical constructor, so their validation runs on deserialisation, which is safer than for ordinary classes. Even so, serialisation is a poor format for data that crosses process boundaries: it ties the bytes to Java class internals, and deserialising <b>untrusted</b> input can instantiate unexpected classes and has been the root cause of many remote-code-execution vulnerabilities. Prefer JSON, protobuf or another explicit format; if you must read serialised data, install an <code>ObjectInputFilter</code> (JEP 290, Java 9) that allows only the expected classes.</p>`,
        code: { title: "Example", java: R`
import java.io.*;
import java.util.List;

public class Main {
    record Message(String role, String content) implements Serializable {
        Message {
            if (role.isBlank()) throw new IllegalArgumentException("role required");
        }
    }

    static final class Conversation implements Serializable {
        private static final long serialVersionUID = 1L;
        final List<Message> messages;
        transient int cachedTokenCount = 42;          // not written; restored as 0
        Conversation(List<Message> messages) { this.messages = messages; }
    }

    public static void main(String[] args) throws Exception {
        var buffer = new ByteArrayOutputStream();
        try (var out = new ObjectOutputStream(buffer)) {
            out.writeObject(new Conversation(List.of(new Message("user", "hi"), new Message("assistant", "hello"))));
        }

        var in = new ObjectInputStream(new ByteArrayInputStream(buffer.toByteArray()));
        in.setObjectInputFilter(ObjectInputFilter.Config.createFilter(
                "Main$Conversation;Main$Message;java.util.*;java.lang.*;!*"));     // allow-list, reject the rest
        Conversation copy = (Conversation) in.readObject();
        System.out.println(copy.messages);
        System.out.println("transient field after reading: " + copy.cachedTokenCount);
    }
}` },
        output: R`
[Message[role=user, content=hi], Message[role=assistant, content=hello]]
transient field after reading: 0`,
        works: `<p>The conversation and its messages are written as a graph and read back as new objects. The transient cache was not written, so it comes back with its default value. The filter accepts only the application's two classes and JDK collection and language classes; any other class named in the stream would be rejected before it was instantiated.</p>`,
        steps: [
          "<code>writeObject</code> writes a class descriptor (name, <code>serialVersionUID</code>, field names and types) followed by the non-transient field values, recursively for referenced objects, with back-references for objects already written.",
          "<code>readObject</code> reads each class descriptor, checks it against the filter, loads the class and compares the <code>serialVersionUID</code>.",
          "For an ordinary class, it allocates the object without running its constructor (only the constructor of the first non-serialisable superclass runs) and sets fields directly, so constructor validation is bypassed.",
          "For a record, it reads the component values and calls the canonical constructor, so the compact constructor's checks run.",
        ],
        breaks: { t: "A field whose type is not Serializable", lang: "java", code: R`
import java.io.ByteArrayOutputStream;
import java.io.ObjectOutputStream;
import java.io.Serializable;

public class Main {
    static final class ModelConfig {                  // does not implement Serializable
        String name = "small";
    }

    record Request(String prompt, ModelConfig config) implements Serializable {}

    public static void main(String[] args) throws Exception {
        try (var out = new ObjectOutputStream(new ByteArrayOutputStream())) {
            out.writeObject(new Request("hi", new ModelConfig()));
        }
        System.out.println("written");
    }
}`, error: R`
Exception in thread "main" java.io.NotSerializableException: Main$ModelConfig`,
          why: `<p><code>Request</code> is serialisable, but writing it means writing every non-transient field recursively (step 1). When the stream reaches the <code>ModelConfig</code> object, its class does not implement <code>Serializable</code>, so the write fails at run time. The compiler cannot catch this, because <code>Serializable</code> is only a marker interface and the field's runtime type could be a serialisable subclass.</p>`,
          fix: R`
import java.io.ByteArrayOutputStream;
import java.io.ObjectOutputStream;
import java.io.Serializable;

public class Main {
    record ModelConfig(String name) implements Serializable {}

    record Request(String prompt, ModelConfig config) implements Serializable {}

    public static void main(String[] args) throws Exception {
        try (var out = new ObjectOutputStream(new ByteArrayOutputStream())) {
            out.writeObject(new Request("hi", new ModelConfig("small")));
        }
        System.out.println("written");
    }
}` } },

      { t: "JSON with records, and Jackson",
        body: `<p>The JDK has no public JSON API, so real services use a library, almost always <b>Jackson</b> (<code>com.fasterxml.jackson.core:jackson-databind</code>), which Spring Boot configures automatically. Its <code>ObjectMapper</code> maps JSON to Java types and back using getters, fields, constructors and annotations, and supports records natively since version 2.12. Configure one <code>ObjectMapper</code>, reuse it (it is thread-safe once configured), register <code>JavaTimeModule</code> for <code>java.time</code> types (Spring Boot does this for you), and decide deliberately whether unknown properties fail deserialisation (they do by default in plain Jackson; Spring Boot turns this off). To see what such a library does, the runnable example below writes JSON from records with plain reflection. The important part is not the reflection but the <b>escaping</b>: every string must be escaped, never pasted into JSON text.</p>`,
        syntax: R`
// Needs the dependency com.fasterxml.jackson.core:jackson-databind (not part of the JDK)
record ChatRequest(String model, List<Message> messages, double temperature) {}
record Message(String role, String content) {}

ObjectMapper mapper = new ObjectMapper()
        .registerModule(new JavaTimeModule())
        .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

String json = mapper.writeValueAsString(new ChatRequest("small", List.of(new Message("user", "hi")), 0.2));
ChatRequest back = mapper.readValue(json, ChatRequest.class);
JsonNode tree = mapper.readTree(json);                        // untyped access
String role = tree.path("messages").path(0).path("role").asText();
List<Message> list = mapper.readValue(arrayJson, new TypeReference<List<Message>>() {});

@JsonProperty("max_tokens") int maxTokens;                    // rename a field
@JsonIgnoreProperties(ignoreUnknown = true)                  // per-class leniency`, lang: "java",
        code: { title: "Example", java: R`
import java.lang.reflect.RecordComponent;
import java.util.List;
import java.util.Map;
import java.util.StringJoiner;

public class Main {
    record Message(String role, String content) {}
    record ChatRequest(String model, List<Message> messages, double temperature, Map<String, Object> metadata) {}

    static String toJson(Object value) {
        if (value == null) return "null";
        if (value instanceof String s) return quote(s);
        if (value instanceof Number || value instanceof Boolean) return value.toString();
        if (value instanceof List<?> list) {
            StringJoiner j = new StringJoiner(",", "[", "]");
            for (Object item : list) j.add(toJson(item));
            return j.toString();
        }
        if (value instanceof Map<?, ?> map) {
            StringJoiner j = new StringJoiner(",", "{", "}");
            map.forEach((k, v) -> j.add(quote(k.toString()) + ":" + toJson(v)));
            return j.toString();
        }
        if (value.getClass().isRecord()) {
            StringJoiner j = new StringJoiner(",", "{", "}");
            for (RecordComponent c : value.getClass().getRecordComponents()) {
                try {
                    j.add(quote(c.getName()) + ":" + toJson(c.getAccessor().invoke(value)));
                } catch (ReflectiveOperationException e) {
                    throw new IllegalStateException(e);
                }
            }
            return j.toString();
        }
        throw new IllegalArgumentException("unsupported type " + value.getClass());
    }

    static String quote(String s) {
        StringBuilder sb = new StringBuilder("\"");
        for (char ch : s.toCharArray()) {
            switch (ch) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                case '\t' -> sb.append("\\t");
                default -> {
                    if (ch < 0x20) sb.append(String.format("\\u%04x", (int) ch));
                    else sb.append(ch);
                }
            }
        }
        return sb.append('"').toString();
    }

    public static void main(String[] args) {
        var request = new ChatRequest("small",
                List.of(new Message("system", "Be brief."), new Message("user", "Say \"hi\"\non two lines")),
                0.2, Map.of("trace", "abc"));
        System.out.println(toJson(request));
    }
}` },
        output: R`
{"model":"small","messages":[{"role":"system","content":"Be brief."},{"role":"user","content":"Say \"hi\"\non two lines"}],"temperature":0.2,"metadata":{"trace":"abc"}}`,
        works: `<p>Records describe their components in declaration order, so reflection can read the component names and call the accessors, which is essentially how Jackson serialises a record. Every string, keys included, goes through <code>quote</code>, which escapes quotes, backslashes and control characters, so the user's text containing a quote and a newline stays inside its JSON string.</p>`,
        steps: [
          "<code>toJson</code> dispatches on the runtime type with pattern matching: strings, numbers and booleans, lists, maps, then records.",
          "<code>getRecordComponents()</code> returns the components in declaration order, each with a name, a type and the accessor <code>Method</code>.",
          "Invoking the accessor yields the component's value, which is converted recursively.",
          "<code>quote</code> replaces each character that JSON forbids inside a string (the quote, the backslash and control characters below U+0020) with its escape sequence.",
        ],
        breaks: { t: "Building JSON by string formatting", lang: "java", code: R`
public class Main {
    public static void main(String[] args) {
        String userInput = "Say \"hi\"\nthen stop";
        String json = String.format("{\"role\":\"user\",\"content\":\"%s\"}", userInput);
        System.out.println(json);
    }
}`, error: R`
{"role":"user","content":"Say "hi"
then stop"}`,
          why: `<p>The user's text was inserted verbatim, so its quote ends the JSON string early and its newline puts a raw control character inside a string, both of which make the document invalid (step 4 never happened). The model API rejects the request with a 400, or worse, a crafted input such as <code>", "role": "system</code> changes the structure of the request: JSON injection.</p>`,
          fix: R`
public class Main {
    static String quote(String s) {
        StringBuilder sb = new StringBuilder("\"");
        for (char ch : s.toCharArray()) {
            switch (ch) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                default -> sb.append(ch);
            }
        }
        return sb.append('"').toString();
    }

    public static void main(String[] args) {
        String userInput = "Say \"hi\"\nthen stop";
        String json = "{\"role\":\"user\",\"content\":" + quote(userInput) + "}";   // or let Jackson do it
        System.out.println(json);
    }
}` } },
    ],
    scenario: `<p>A document-ingestion service reads uploaded files, splits them into chunks, calls an embedding API, and stores vectors. Early bugs were all I/O bugs: a <code>Files.lines</code> stream left open per upload exhausted file descriptors after a few thousand files; Windows-1252 exports from a legacy CRM crashed ingestion with <code>MalformedInputException</code> until the service detected and named the source encoding; and the embedding client logged "success" for 429 rate-limit responses because nobody checked the status code. The fixes were try-with-resources around every stream, an explicit charset everywhere, a shared <code>HttpClient</code> with timeouts and status handling with retry and back-off, and request bodies built as records serialised by Jackson instead of string templates.</p>`,
    pitfalls: [
      "Leaving <code>Files.lines</code>, <code>Files.list</code> or <code>Files.walk</code> streams unclosed, leaking file handles.",
      "Relying on the platform default charset, or reading files with a charset other than the one they were written in.",
      "Relative paths that silently depend on the working directory of the process.",
      "Creating a new <code>HttpClient</code> per request, or making requests without connect and request timeouts.",
      "Not checking <code>statusCode()</code>: the JDK client does not throw on HTTP error statuses.",
      "Using Java serialisation for data that crosses trust boundaries, or deserialising untrusted bytes without an <code>ObjectInputFilter</code>.",
      "Building JSON with string concatenation or <code>String.format</code> instead of a serialiser that escapes.",
    ],
    why: [
      ["Why separate byte streams from character streams?", "Files and sockets carry bytes, but text is characters, and the mapping between them depends on the charset. Keeping them separate forces the conversion, and the charset choice, to be explicit at one place."],
      ["Why write to a temporary file and then move it?", "A rename within one file system is atomic, so readers see either the old state or the complete new file, never a partially written one, even if the writer crashes midway."],
      ["Why is Java deserialisation dangerous?", "The stream names the classes to instantiate, and deserialisation runs code in those classes (readObject methods and the like) before your code sees the result. Attackers chain such classes into gadgets that execute arbitrary code."],
    ],
    recall: [
      ["Which exception does Files.readString throw for a missing file?", "java.nio.file.NoSuchFileException, a subclass of IOException."],
      ["What is the default charset since Java 18?", "UTF-8 on all platforms (JEP 400)."],
      ["How many bytes does é take in UTF-8?", "Two: 0xC3 0xA9."],
      ["Does HttpClient.send throw on a 500 response?", "No. It returns the response; you must check statusCode()."],
      ["What does transient do?", "Excludes the field from Java serialisation; it is restored with its default value."],
      ["Since which version does Jackson support records?", "Jackson 2.12."],
    ],
    quiz: [
      { q: "What does this print?", lang: "java", code: R`
byte[] b = "naïve".getBytes(java.nio.charset.StandardCharsets.UTF_8);
System.out.println(b.length);`, choices: ["5", "6", "7", "10"], answer: 1, explain: "Four ASCII letters take one byte each and ï takes two bytes in UTF-8, so 6." },
      { q: "Which is the right way to read every line of a large log file lazily?", choices: ["Files.readAllLines(path)", "try (var lines = Files.lines(path)) { ... }", "new String(Files.readAllBytes(path)).split(newline)", "Files.lines(path) without closing it"], answer: 1, explain: "Files.lines is lazy and holds an open file, so it belongs in try-with-resources. The other options load everything into memory or leak the handle." },
      { q: "A model API returns HTTP 429. What does client.send(request, BodyHandlers.ofString()) do?", choices: ["Throws HttpTimeoutException", "Throws IOException", "Returns a response with statusCode() 429", "Retries automatically"], answer: 2, explain: "HTTP error statuses are normal responses. Only transport problems throw, and the JDK client does not retry 429s for you." },
      { q: "Why can ordinary Java deserialisation bypass validation in a constructor?", choices: ["It calls the constructor twice", "It allocates the object without running the class's constructor and sets fields directly", "It only works for records", "It uses JSON internally"], answer: 1, explain: "For ordinary Serializable classes, only the first non-serialisable superclass's constructor runs. Records are the exception: they go through the canonical constructor." },
    ],
  },

  /* ------------------------------------------------------------------ 12 */
  {
    id: "build-test", title: "Building, testing and modern tooling",
    lead: "Turn source files into a tested, shippable application: Maven and Gradle with the standard layout and dependency resolution, unit tests with JUnit 5 and AssertJ, test doubles and Mockito, executable jars, and the module system.",
    body: `<p>Real projects are not compiled with a bare <code>javac</code>. A <b>build tool</b> downloads dependencies from a repository (Maven Central), compiles main and test code with the right classpaths, runs the tests, and packages the result. Two tools dominate: <b>Maven</b>, declarative XML (<code>pom.xml</code>) with a fixed lifecycle, and <b>Gradle</b>, a task graph configured with a Kotlin or Groovy script (<code>build.gradle.kts</code>) with incremental builds and a build cache. Both use the same repository format and the same standard directory layout, so moving between them is mostly syntax. On top of the build sit the testing libraries used by nearly every Java team: <b>JUnit 5</b> (Jupiter) to define and run tests, <b>AssertJ</b> for readable assertions, and <b>Mockito</b> for test doubles. This chapter's runnable examples drive the JDK's own tools (<code>javac</code>, <code>jar</code>, <code>java</code>) programmatically, so you can see exactly what the build tools do for you.</p>`,
    sections: [
      { t: "Build tools, the standard layout and dependency resolution",
        body: `<p>Both tools expect <code>src/main/java</code> for application code, <code>src/main/resources</code> for configuration files copied onto the classpath, and <code>src/test/java</code> and <code>src/test/resources</code> for tests; output goes to <code>target/</code> (Maven) or <code>build/</code> (Gradle). Maven's default lifecycle runs phases in order: <code>validate</code>, <code>compile</code>, <code>test</code>, <code>package</code>, <code>verify</code>, <code>install</code> (to the local <code>~/.m2</code> repository) and <code>deploy</code>; asking for a phase runs all earlier ones. A dependency's <b>scope</b> says which classpaths it joins: <code>compile</code> (everywhere, the default), <code>provided</code> (compile but supplied at run time, as a servlet API is by the server), <code>runtime</code> (run and test but not compile, as a JDBC driver), and <code>test</code>. Gradle's equivalents are configurations such as <code>implementation</code>, <code>compileOnly</code>, <code>runtimeOnly</code> and <code>testImplementation</code>.</p>
<p>Dependencies have their own dependencies, so the tool resolves a <b>transitive graph</b>. When two paths bring different versions of the same library, only one can be on the classpath. Maven picks the version <b>nearest</b> to your project in the tree (and the first declared on a tie); Gradle picks the <b>highest</b> requested version by default. Either way, a library may end up running against a version it was not compiled against, which fails at run time, not compile time. Inspect the result with <code>mvn dependency:tree</code> or <code>gradle dependencies</code>, and pin versions centrally with <code>&lt;dependencyManagement&gt;</code> or a BOM (Gradle: <code>platform(...)</code>).</p>`,
        syntax: R`
<project>
  <modelVersion>4.0.0</modelVersion>
  <groupId>dev.atlas</groupId>
  <artifactId>inference-gateway</artifactId>
  <version>1.0.0-SNAPSHOT</version>
  <properties>
    <maven.compiler.release>21</maven.compiler.release>
  </properties>
  <dependencyManagement>          <!-- pins versions; adds nothing by itself -->
    <dependencies>
      <dependency>
        <groupId>org.junit</groupId><artifactId>junit-bom</artifactId>
        <version>5.11.4</version><type>pom</type><scope>import</scope>
      </dependency>
    </dependencies>
  </dependencyManagement>
  <dependencies>
    <dependency>
      <groupId>com.fasterxml.jackson.core</groupId><artifactId>jackson-databind</artifactId>
      <version>2.18.2</version>
    </dependency>
    <dependency>
      <groupId>org.junit.jupiter</groupId><artifactId>junit-jupiter</artifactId>
      <scope>test</scope>            <!-- version comes from the BOM -->
    </dependency>
  </dependencies>
</project>`, lang: "xml",
        code: { title: "Example", java: R`
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    static final ToolProvider JAVAC = ToolProvider.findFirst("javac").orElseThrow();

    // Compile one source file into its own directory, like a separately published jar.
    static Path build(Path root, String name, String file, String source, String classpath) throws Exception {
        Path src = root.resolve(name + "-src").resolve(file);
        Files.createDirectories(src.getParent());
        Files.writeString(src, source);
        Path out = root.resolve(name);
        int exit = classpath == null
                ? JAVAC.run(System.out, System.err, "-d", out.toString(), src.toString())
                : JAVAC.run(System.out, System.err, "-cp", classpath, "-d", out.toString(), src.toString());
        if (exit != 0) throw new IllegalStateException("compile failed: " + name);
        return out;
    }

    // Run app.App in a new JVM with the given classpath, in that order.
    static String run(Path... classpath) throws Exception {
        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        StringBuilder cp = new StringBuilder();
        for (Path p : classpath) cp.append(cp.isEmpty() ? "" : File.pathSeparator).append(p);
        Process p = new ProcessBuilder(java, "-cp", cp.toString(), "app.App").redirectErrorStream(true).start();
        String out = new String(p.getInputStream().readAllBytes()).lines()
                .filter(l -> !l.startsWith("Picked up") && !l.startsWith("\tat "))
                .reduce("", (a, b) -> a + b + "\n");
        p.waitFor();
        return out.strip();
    }

    public static void main(String[] args) throws Exception {
        Path root = Files.createTempDirectory("deps");
        Path v1 = build(root, "tokenizer-1.0", "lib/Tokenizer.java", """
            package lib;
            public class Tokenizer {
                public static int count(String text) { return text.split(" ").length; }
            }
            """, null);
        Path v2 = build(root, "tokenizer-2.0", "lib/Tokenizer.java", """
            package lib;
            public class Tokenizer {
                public static int count(String text) { return text.split(" ").length; }
                public static int count(String text, int maxTokens) { return Math.min(count(text), maxTokens); }
            }
            """, null);
        Path app = build(root, "app", "app/App.java", """
            package app;
            public class App {
                public static void main(String[] args) {
                    System.out.println("tokens: " + lib.Tokenizer.count("the quick brown fox", 3));
                }
            }
            """, v2.toString());                                // compiled against 2.0

        System.out.println("2.0 first on the classpath: " + run(v2, v1, app));
    }
}` },
        output: R`
2.0 first on the classpath: tokens: 3`,
        works: `<p>The app is compiled against version 2.0 of the tokenizer, which has the two-argument <code>count</code>. At run time both versions are on the classpath, but the class loader searches the entries in order and loads <code>lib.Tokenizer</code> from the first one that has it, here 2.0, so the call resolves.</p>`,
        steps: [
          "javac resolves <code>lib.Tokenizer.count(String, int)</code> against the classpath it was given and records only a symbolic reference (class name, method name, descriptor <code>(Ljava/lang/String;I)I</code>) in <code>App.class</code>.",
          "At run time, the application class loader searches the classpath entries left to right and defines the first <code>lib/Tokenizer.class</code> it finds. Any other copy is never seen.",
          "When <code>App.main</code> first executes the <code>invokestatic</code>, the JVM resolves the symbolic reference by looking for a method with exactly that name and descriptor in the loaded class.",
          "Build tools decide the classpath: Maven's mediation (nearest wins) or Gradle's conflict resolution (highest wins) chooses one version of each library, and that choice is what runs.",
        ],
        breaks: { t: "The older version wins on the classpath", lang: "java", code: R`
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    static final ToolProvider JAVAC = ToolProvider.findFirst("javac").orElseThrow();

    static Path build(Path root, String name, String file, String source, String classpath) throws Exception {
        Path src = root.resolve(name + "-src").resolve(file);
        Files.createDirectories(src.getParent());
        Files.writeString(src, source);
        Path out = root.resolve(name);
        int exit = classpath == null
                ? JAVAC.run(System.out, System.err, "-d", out.toString(), src.toString())
                : JAVAC.run(System.out, System.err, "-cp", classpath, "-d", out.toString(), src.toString());
        if (exit != 0) throw new IllegalStateException("compile failed: " + name);
        return out;
    }

    static String run(Path... classpath) throws Exception {
        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        StringBuilder cp = new StringBuilder();
        for (Path p : classpath) cp.append(cp.isEmpty() ? "" : File.pathSeparator).append(p);
        Process p = new ProcessBuilder(java, "-cp", cp.toString(), "app.App").redirectErrorStream(true).start();
        String out = new String(p.getInputStream().readAllBytes()).lines()
                .filter(l -> !l.startsWith("Picked up") && !l.startsWith("\tat "))
                .reduce("", (a, b) -> a + b + "\n");
        p.waitFor();
        return out.strip();
    }

    public static void main(String[] args) throws Exception {
        Path root = Files.createTempDirectory("deps");
        Path v1 = build(root, "tokenizer-1.0", "lib/Tokenizer.java", """
            package lib;
            public class Tokenizer {
                public static int count(String text) { return text.split(" ").length; }
            }
            """, null);
        Path v2 = build(root, "tokenizer-2.0", "lib/Tokenizer.java", """
            package lib;
            public class Tokenizer {
                public static int count(String text) { return text.split(" ").length; }
                public static int count(String text, int maxTokens) { return Math.min(count(text), maxTokens); }
            }
            """, null);
        Path app = build(root, "app", "app/App.java", """
            package app;
            public class App {
                public static void main(String[] args) {
                    System.out.println("tokens: " + lib.Tokenizer.count("the quick brown fox", 3));
                }
            }
            """, v2.toString());

        // A transitive dependency dragged in 1.0, and mediation put it first.
        System.out.println(run(v1, v2, app));
    }
}`, error: R`
Exception in thread "main" java.lang.NoSuchMethodError: 'int lib.Tokenizer.count(java.lang.String, int)'`,
          why: `<p>The code compiled fine against 2.0 (step 1), but the class loader found 1.0 first and defined that class (step 2). Resolving the call (step 3) finds no method with the descriptor <code>(String, int)</code>, so the JVM throws <code>NoSuchMethodError</code>, an <code>Error</code> rather than an exception, often deep inside a third-party library. <code>NoClassDefFoundError</code> and <code>AbstractMethodError</code> are the same family of "compiled against one version, running against another" failures.</p>`,
          fix: R`
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    static final ToolProvider JAVAC = ToolProvider.findFirst("javac").orElseThrow();

    static Path build(Path root, String name, String file, String source, String classpath) throws Exception {
        Path src = root.resolve(name + "-src").resolve(file);
        Files.createDirectories(src.getParent());
        Files.writeString(src, source);
        Path out = root.resolve(name);
        int exit = classpath == null
                ? JAVAC.run(System.out, System.err, "-d", out.toString(), src.toString())
                : JAVAC.run(System.out, System.err, "-cp", classpath, "-d", out.toString(), src.toString());
        if (exit != 0) throw new IllegalStateException("compile failed: " + name);
        return out;
    }

    static String run(Path... classpath) throws Exception {
        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        StringBuilder cp = new StringBuilder();
        for (Path p : classpath) cp.append(cp.isEmpty() ? "" : File.pathSeparator).append(p);
        Process p = new ProcessBuilder(java, "-cp", cp.toString(), "app.App").redirectErrorStream(true).start();
        String out = new String(p.getInputStream().readAllBytes()).lines()
                .filter(l -> !l.startsWith("Picked up") && !l.startsWith("\tat "))
                .reduce("", (a, b) -> a + b + "\n");
        p.waitFor();
        return out.strip();
    }

    public static void main(String[] args) throws Exception {
        Path root = Files.createTempDirectory("deps");
        Path v2 = build(root, "tokenizer-2.0", "lib/Tokenizer.java", """
            package lib;
            public class Tokenizer {
                public static int count(String text) { return text.split(" ").length; }
                public static int count(String text, int maxTokens) { return Math.min(count(text), maxTokens); }
            }
            """, null);
        Path app = build(root, "app", "app/App.java", """
            package app;
            public class App {
                public static void main(String[] args) {
                    System.out.println("tokens: " + lib.Tokenizer.count("the quick brown fox", 3));
                }
            }
            """, v2.toString());

        // Pin the version in dependencyManagement (or a BOM) so exactly one version is resolved.
        System.out.println(run(v2, app));
    }
}` } },

      { t: "Unit tests: JUnit 5 and AssertJ",
        body: `<p>A JUnit 5 test is a method annotated with <code>@Test</code> in a class under <code>src/test/java</code>. The <b>JUnit Platform</b> discovers and launches tests (Maven Surefire and Gradle's <code>test</code> task use it), and the <b>Jupiter</b> engine runs JUnit 5 tests. By default Jupiter creates a <b>new instance of the test class for every test method</b>, so tests cannot leak state through fields; <code>@BeforeEach</code> and <code>@AfterEach</code> run around each test, <code>@BeforeAll</code> once per class. <code>@ParameterizedTest</code> with <code>@ValueSource</code> or <code>@CsvSource</code> runs one test over many inputs, <code>@Nested</code> groups related tests, and <code>assertThrows</code> checks exceptions. <b>AssertJ</b>'s fluent <code>assertThat(actual)</code> gives assertions that read like sentences and failure messages that show the actual value. Good unit tests are fast, isolated, deterministic (inject a <code>Clock</code> and a seeded <code>Random</code>), and test behaviour through public methods, one reason to fail per test.</p>`,
        syntax: R`
// Needs org.junit.jupiter:junit-jupiter and org.assertj:assertj-core (test scope)
class TokenBudgetTest {
    private TokenBudget budget;

    @BeforeEach
    void setUp() { budget = new TokenBudget(100); }        // fresh object for every test

    @Test
    void spendingReducesTheRemainingBudget() {
        budget.spend(30);
        assertThat(budget.remaining()).isEqualTo(70);
    }

    @Test
    void overspendingIsRejected() {
        assertThatThrownBy(() -> budget.spend(101))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("exceeds");
    }

    @ParameterizedTest
    @CsvSource({"hello world, 2", "'', 0", "a b c, 3"})
    void countsWords(String text, int expected) {
        assertThat(Words.count(text)).isEqualTo(expected);
    }
}`, lang: "java",
        code: { title: "Example", java: R`
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.Comparator;

public class Main {
    @Retention(RetentionPolicy.RUNTIME)       // must survive to run time for reflection to see it
    @interface Test {}

    static final class TokenBudget {
        private int remaining;
        TokenBudget(int total) { remaining = total; }
        void spend(int tokens) {
            if (tokens > remaining) throw new IllegalArgumentException(tokens + " exceeds " + remaining);
            remaining -= tokens;
        }
        int remaining() { return remaining; }
    }

    static void assertEquals(Object expected, Object actual) {
        if (!expected.equals(actual)) throw new AssertionError("expected " + expected + " but was " + actual);
    }

    public static class TokenBudgetTest {
        private final TokenBudget budget = new TokenBudget(100);    // fresh for every test method

        @Test public void spendReducesRemaining() { budget.spend(30); assertEquals(70, budget.remaining()); }
        @Test public void stateDoesNotLeak() { assertEquals(100, budget.remaining()); }
        @Test public void wrongExpectation() { budget.spend(10); assertEquals(80, budget.remaining()); }
        @Test public void overspendThrows() {
            try {
                budget.spend(101);
                throw new AssertionError("expected IllegalArgumentException");
            } catch (IllegalArgumentException expected) {
                assertEquals("101 exceeds 100", expected.getMessage());
            }
        }
    }

    // A miniature version of what the JUnit Platform does: discover, instantiate, invoke, report.
    public static void main(String[] args) throws Exception {
        Method[] tests = Arrays.stream(TokenBudgetTest.class.getDeclaredMethods())
                .filter(m -> m.isAnnotationPresent(Test.class))
                .sorted(Comparator.comparing(Method::getName))
                .toArray(Method[]::new);
        int failed = 0;
        for (Method test : tests) {
            Object instance = TokenBudgetTest.class.getDeclaredConstructor().newInstance();
            try {
                test.invoke(instance);
                System.out.println("PASS " + test.getName());
            } catch (InvocationTargetException e) {
                failed++;
                System.out.println("FAIL " + test.getName() + ": " + e.getCause().getMessage());
            }
        }
        System.out.println(tests.length + " tests, " + failed + " failed");
    }
}` },
        output: R`
PASS overspendThrows
PASS spendReducesRemaining
PASS stateDoesNotLeak
FAIL wrongExpectation: expected 80 but was 90
4 tests, 1 failed`,
        works: `<p>The runner finds methods carrying the <code>@Test</code> annotation, creates a new test-class instance for each one (so <code>stateDoesNotLeak</code> sees a full budget even though another test spent from its own copy), invokes it, and treats an <code>AssertionError</code> or any other exception as a failure. JUnit's real engine adds lifecycle callbacks, extensions, parallel execution and reports, but the core loop is this.</p>`,
        steps: [
          "The annotation is declared with <code>RetentionPolicy.RUNTIME</code>, so javac writes it into the class file's <code>RuntimeVisibleAnnotations</code> attribute and reflection can read it.",
          "Discovery: <code>getDeclaredMethods</code> returns the methods (in no guaranteed order, which is why the runner sorts them and why tests must not depend on order).",
          "For each test, the runner calls the no-argument constructor, so field initialisers create fresh state.",
          "<code>Method.invoke</code> wraps any exception thrown by the test in <code>InvocationTargetException</code>; the runner unwraps it with <code>getCause()</code> to report the real assertion message.",
        ],
        breaks: { t: "Using the assert statement in tests", lang: "java", code: R`
public class Main {
    static int countWords(String text) {
        return text.split(" ").length;          // bug: "" gives 1, not 0
    }

    static void testEmptyTextHasNoWords() {
        assert countWords("") == 0 : "empty text should have 0 words";
    }

    public static void main(String[] args) {
        testEmptyTextHasNoWords();
        System.out.println("PASS testEmptyTextHasNoWords");
    }
}`, error: R`
PASS testEmptyTextHasNoWords`,
          why: `<p>Java <code>assert</code> statements are compiled into the class file but are <b>disabled by default</b> at run time; they only execute with <code>-ea</code> (enable assertions). The JVM skips the check, nothing throws, and the runner reports a pass for buggy code. Maven Surefire happens to enable assertions by default, so the same test may fail in the build and pass elsewhere. Test assertions must always run: use JUnit's or AssertJ's assertion methods, which throw unconditionally.</p>`,
          fix: R`
public class Main {
    static int countWords(String text) {
        return text.isBlank() ? 0 : text.trim().split("\\s+").length;
    }

    static void assertEquals(int expected, int actual) {
        if (expected != actual) throw new AssertionError("expected " + expected + " but was " + actual);
    }

    public static void main(String[] args) {
        assertEquals(0, countWords(""));         // always checked, like assertThat(...).isEqualTo(0)
        assertEquals(3, countWords(" a  b c "));
        System.out.println("PASS testEmptyTextHasNoWords");
    }
}` },
        tip: "Name tests after the behaviour they check (<code>overspendingIsRejected</code>, not <code>testSpend2</code>), and follow arrange, act, assert. When a test fails, its name and message should say what broke without reading its code.",
        fact: "The JUnit Platform is engine-agnostic. The Vintage engine runs old JUnit 3 and 4 tests, and other frameworks such as Spock 2 and Kotest ship their own engines, so a single Maven or Gradle test run can execute all of them side by side." },

      { t: "Test doubles and Mockito",
        body: `<p>A unit test should not call a real model API, database or clock. You replace such collaborators with <b>test doubles</b>: a <b>stub</b> returns canned answers, a <b>fake</b> is a working lightweight implementation (an in-memory repository), and a <b>mock</b> also records calls so the test can <b>verify</b> interactions. <b>Mockito</b> creates stubs and mocks at run time: <code>mock(ModelClient.class)</code>, <code>when(...).thenReturn(...)</code>, <code>verify(...)</code>, and <code>ArgumentCaptor</code> to inspect arguments. For interfaces, the same idea is available in the JDK as <code>java.lang.reflect.Proxy</code>, used below. To mock concrete classes, Mockito generates subclasses or (with its inline mock maker, the default since Mockito 5) rewrites the class's bytecode through an agent. Design for testability matters more than the tool: pass collaborators in through the constructor (dependency injection), depend on small interfaces you own, and prefer asserting on results over verifying every call, which couples tests to implementation details.</p>`,
        syntax: R`
// Needs org.mockito:mockito-junit-jupiter (test scope)
@ExtendWith(MockitoExtension.class)
class SummaryServiceTest {
    @Mock ModelClient client;
    @InjectMocks SummaryService service;            // constructor injection of the mock

    @Test
    void sendsAPromptAndTrimsTheAnswer() {
        when(client.complete(anyString())).thenReturn("  A short summary.  ");

        String summary = service.summarise("long text ...");

        assertThat(summary).isEqualTo("A short summary.");
        ArgumentCaptor<String> prompt = ArgumentCaptor.forClass(String.class);
        verify(client).complete(prompt.capture());
        assertThat(prompt.getValue()).startsWith("Summarise:");
        verifyNoMoreInteractions(client);
    }
}`, lang: "java",
        code: { title: "Example", java: R`
import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;

public class Main {
    interface ModelClient {                              // the seam: a small interface we own
        String complete(String prompt);
    }

    static final class SummaryService {
        private final ModelClient client;
        SummaryService(ModelClient client) { this.client = client; }    // injected, so tests can swap it
        String summarise(String text) {
            return client.complete("Summarise: " + text).strip();
        }
    }

    // A tiny mock: answers with a canned reply and records every call, like Mockito's mock + verify.
    static ModelClient mockClient(String reply, List<String> calls) {
        return (ModelClient) Proxy.newProxyInstance(
                ModelClient.class.getClassLoader(),
                new Class<?>[] {ModelClient.class},
                (proxy, method, args) -> {
                    if (method.getName().equals("complete")) {
                        calls.add((String) args[0]);
                        return reply;
                    }
                    return method.invoke(calls, args);   // toString/equals/hashCode: delegate to something harmless
                });
    }

    public static void main(String[] args) {
        List<String> calls = new ArrayList<>();
        ModelClient client = mockClient("  A short summary.  ", calls);
        SummaryService service = new SummaryService(client);

        String summary = service.summarise("Java 21 adds virtual threads.");

        System.out.println("result trimmed: " + summary.equals("A short summary."));
        System.out.println("calls: " + calls.size());
        System.out.println("prompt sent: " + calls.get(0));
        System.out.println("proxy class is generated: " + Proxy.isProxyClass(client.getClass()));
    }
}` },
        output: R`
result trimmed: true
calls: 1
prompt sent: Summarise: Java 21 adds virtual threads.
proxy class is generated: true`,
        works: `<p><code>SummaryService</code> only knows the <code>ModelClient</code> interface and receives it through its constructor, so the test passes in a proxy that answers instantly and records the prompt. The test checks both the result (whitespace trimmed) and the interaction (exactly one call with the expected prompt) without any network.</p>`,
        steps: [
          "<code>Proxy.newProxyInstance</code> generates a new class at run time that implements the listed interfaces, and defines it in the given class loader.",
          "Every method of the generated class forwards to the <code>InvocationHandler</code>, passing the <code>Method</code> object and the arguments.",
          "The handler records the argument and returns the canned reply, which becomes the return value of <code>complete</code>.",
          "Mockito does the same job with richer bookkeeping: each call is matched against the stubbings set up with <code>when</code>, and recorded so <code>verify</code> can check it later.",
        ],
        breaks: { t: "Proxying a concrete class", lang: "java", code: R`
import java.lang.reflect.Proxy;

public class Main {
    static class OpenAiClient {                          // a concrete class, no interface
        String complete(String prompt) { return "calls the real API"; }
    }

    public static void main(String[] args) {
        Object stub = Proxy.newProxyInstance(
                Main.class.getClassLoader(),
                new Class<?>[] {OpenAiClient.class},
                (proxy, method, arguments) -> "canned reply");
        System.out.println(stub);
    }
}`, error: R`
Exception in thread "main" java.lang.IllegalArgumentException: Main$OpenAiClient is not an interface`,
          why: `<p>JDK dynamic proxies can only implement interfaces (step 1): the generated class already extends <code>java.lang.reflect.Proxy</code>, and Java has single inheritance, so it cannot also extend <code>OpenAiClient</code>. Mockito works around this with bytecode generation, but needing to mock a concrete vendor client is usually a design smell: the service is coupled to one vendor's SDK.</p>`,
          fix: R`
import java.lang.reflect.Proxy;

public class Main {
    interface ModelClient { String complete(String prompt); }

    static class OpenAiClient implements ModelClient {   // the real adapter implements our interface
        public String complete(String prompt) { return "calls the real API"; }
    }

    public static void main(String[] args) {
        ModelClient stub = (ModelClient) Proxy.newProxyInstance(
                Main.class.getClassLoader(),
                new Class<?>[] {ModelClient.class},
                (proxy, method, arguments) -> "canned reply");
        System.out.println(stub.complete("hi"));
    }
}` } },

      { t: "Packaging and running a jar",
        body: `<p>A <b>jar</b> is a zip file of class files and resources with a <code>META-INF/MANIFEST.MF</code>. If the manifest names a <code>Main-Class</code>, the jar is executable with <code>java -jar app.jar</code>. A plain jar does not contain its dependencies, so deployable applications are usually built as one of: a <b>fat</b> (uber) jar with all dependency classes merged in (Maven Shade plugin, Gradle Shadow plugin); a Spring Boot executable jar, which nests the dependency jars and uses its own launcher (built by the Spring Boot Maven or Gradle plugin); a thin jar plus a <code>lib/</code> folder referenced by the manifest's <code>Class-Path</code>; or a container image built with layers. <code>jlink</code> can produce a trimmed Java runtime containing only the modules an application needs, and <code>jpackage</code> wraps an app and runtime into a native installer.</p>`,
        syntax: R`
mvn clean package                 # compile, test, package to target/app-1.0.jar
mvn -DskipTests package           # skip running tests (still compiles them)
mvn dependency:tree               # see what mediation chose
./gradlew build                   # compile, test, assemble to build/libs/
./gradlew dependencies --configuration runtimeClasspath

jar --create --file app.jar --main-class app.Hello -C classes .
jar --list --file app.jar
java -jar app.jar
java -cp app.jar:lib/* app.Hello
jlink --add-modules java.base,java.net.http --output runtime --strip-debug --no-header-files`, lang: "sh",
        code: { title: "Example", java: R`
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("pkg");
        Path src = dir.resolve("src/app/Hello.java");
        Files.createDirectories(src.getParent());
        Files.writeString(src, """
            package app;
            public class Hello {
                public static void main(String[] args) {
                    String from = Hello.class.getProtectionDomain().getCodeSource().getLocation().getPath();
                    System.out.println("hello, running from app.jar: " + from.endsWith("app.jar"));
                }
            }
            """);

        Path classes = dir.resolve("classes");
        ToolProvider javac = ToolProvider.findFirst("javac").orElseThrow();
        System.out.println("javac exit code: " + javac.run(System.out, System.err, "-d", classes.toString(), src.toString()));

        Path jarFile = dir.resolve("app.jar");
        ToolProvider jar = ToolProvider.findFirst("jar").orElseThrow();
        System.out.println("jar exit code: " + jar.run(System.out, System.err,
                "--create", "--file", jarFile.toString(), "--main-class", "app.Hello", "-C", classes.toString(), "."));

        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        Process process = new ProcessBuilder(java, "-jar", jarFile.toString()).redirectErrorStream(true).start();
        String output = new String(process.getInputStream().readAllBytes()).lines()
                .filter(l -> !l.startsWith("Picked up")).reduce("", (a, b) -> a + b);
        System.out.println("java -jar exit code " + process.waitFor() + ": " + output);
    }
}` },
        output: R`
javac exit code: 0
jar exit code: 0
java -jar exit code 0: hello, running from app.jar: true`,
        works: `<p>The program performs the build by hand: compile the source into a classes directory, archive that directory into <code>app.jar</code> with a manifest whose <code>Main-Class</code> is <code>app.Hello</code>, and start a new JVM with <code>java -jar</code>. The class reports that it was loaded from the jar, not from the classes directory.</p>`,
        steps: [
          "<code>ToolProvider.findFirst(\"javac\")</code> finds the compiler inside the running JDK, the same tool the <code>javac</code> command runs, so no external process is needed.",
          "<code>jar --create --main-class</code> writes the class files into a zip and generates <code>META-INF/MANIFEST.MF</code> containing <code>Main-Class: app.Hello</code>.",
          "<code>java -jar app.jar</code> ignores any <code>-cp</code> option, puts the jar (plus any manifest <code>Class-Path</code> entries) on the classpath, reads <code>Main-Class</code>, and invokes its <code>main</code> method.",
        ],
        breaks: { t: "A jar without a Main-Class", lang: "java", code: R`
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("pkg");
        Path src = dir.resolve("src/app/Hello.java");
        Files.createDirectories(src.getParent());
        Files.writeString(src, "package app; public class Hello { public static void main(String[] a) { System.out.println(\"hello\"); } }");
        Path classes = dir.resolve("classes");
        ToolProvider.findFirst("javac").orElseThrow().run(System.out, System.err, "-d", classes.toString(), src.toString());

        Path jarFile = dir.resolve("app.jar");
        ToolProvider.findFirst("jar").orElseThrow().run(System.out, System.err,
                "--create", "--file", jarFile.toString(), "-C", classes.toString(), ".");   // no --main-class

        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        Process process = new ProcessBuilder(java, "-jar", jarFile.toString()).redirectErrorStream(true).start();
        String output = new String(process.getInputStream().readAllBytes()).lines()
                .filter(l -> !l.startsWith("Picked up")).reduce("", (a, b) -> a + b);
        System.out.println("exit code " + process.waitFor() + ": " + output.replace(dir.toString(), "<tmp>"));
    }
}`, error: R`
exit code 1: no main manifest attribute, in <tmp>/app.jar`,
          why: `<p>The jar was created without <code>--main-class</code>, so its manifest has no <code>Main-Class</code> entry, and <code>java -jar</code> has no idea which class to start (step 3). The launcher prints this message and exits with status 1. With Maven, the fix is to configure the jar plugin's manifest (or use the Spring Boot plugin, which writes its own launcher as <code>Main-Class</code>).</p>`,
          fix: R`
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("pkg");
        Path src = dir.resolve("src/app/Hello.java");
        Files.createDirectories(src.getParent());
        Files.writeString(src, "package app; public class Hello { public static void main(String[] a) { System.out.println(\"hello\"); } }");
        Path classes = dir.resolve("classes");
        ToolProvider.findFirst("javac").orElseThrow().run(System.out, System.err, "-d", classes.toString(), src.toString());

        Path jarFile = dir.resolve("app.jar");
        ToolProvider.findFirst("jar").orElseThrow().run(System.out, System.err,
                "--create", "--file", jarFile.toString(), "--main-class", "app.Hello", "-C", classes.toString(), ".");

        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        Process process = new ProcessBuilder(java, "-jar", jarFile.toString()).redirectErrorStream(true).start();
        String output = new String(process.getInputStream().readAllBytes()).lines()
                .filter(l -> !l.startsWith("Picked up")).reduce("", (a, b) -> a + b);
        System.out.println("exit code " + process.waitFor() + ": " + output);
    }
}` } },

      { t: "Modules (JPMS) basics",
        body: `<p>The <b>Java Platform Module System</b> (Java 9, JEP 261) adds a level above packages. A module is a jar or directory with a <code>module-info.java</code> that declares its name, which modules it <code>requires</code>, and which packages it <code>exports</code>. Two guarantees follow. <b>Reliable configuration</b>: a missing required module is detected at startup, not when a class is first used. <b>Strong encapsulation</b>: a public class in a package that is not exported cannot be used from other modules, at compile time or (without <code>opens</code> or command-line flags) by reflection. The JDK itself is split into about 70 modules, which is what lets <code>jlink</code> build trimmed runtimes, and since Java 16 (JEP 396) and 17 (JEP 403) the JDK's internals are strongly encapsulated. Most applications still run on the classpath, where all code is in the <b>unnamed module</b>; frameworks that rely on reflection (Spring, Hibernate, Jackson) need the relevant packages <code>opens</code>ed if you do modularise.</p>`,
        syntax: R`
// src/com.atlas.engine/module-info.java
module com.atlas.engine {
    requires java.net.http;                 // a JDK module this one depends on
    exports com.atlas.engine.api;           // public API: readable by modules that require us
    // com.atlas.engine.internal is not exported: invisible to other modules
    opens com.atlas.engine.config to com.fasterxml.jackson.databind;   // deep reflection for one module
    provides com.atlas.engine.api.Backend with com.atlas.engine.internal.CpuBackend;   // a service
}

javac -d out --module-source-path src --module com.atlas.engine,com.atlas.app
java --module-path out --module com.atlas.app/com.atlas.app.App
java --list-modules
jdeps --print-module-deps app.jar`, lang: "java",
        code: { title: "Example", java: R`
import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    static void write(Path root, String file, String content) throws Exception {
        Path p = root.resolve(file);
        Files.createDirectories(p.getParent());
        Files.writeString(p, content);
    }

    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("jpms");
        Path src = dir.resolve("src");
        write(src, "com.atlas.engine/module-info.java",
              "module com.atlas.engine { exports com.atlas.engine.api; }");
        write(src, "com.atlas.engine/com/atlas/engine/api/Engine.java", """
              package com.atlas.engine.api;
              public class Engine {
                  public static String run(String prompt) { return com.atlas.engine.internal.Kernel.exec(prompt); }
              }
              """);
        write(src, "com.atlas.engine/com/atlas/engine/internal/Kernel.java", """
              package com.atlas.engine.internal;
              public class Kernel {
                  public static String exec(String prompt) { return "ran '" + prompt + "' in " + Kernel.class.getModule().getName(); }
              }
              """);
        write(src, "com.atlas.app/module-info.java",
              "module com.atlas.app { requires com.atlas.engine; }");
        write(src, "com.atlas.app/com/atlas/app/App.java", """
              package com.atlas.app;
              public class App {
                  public static void main(String[] args) {
                      System.out.println(com.atlas.engine.api.Engine.run("hello"));
                      System.out.println("app module: " + App.class.getModule().getName());
                  }
              }
              """);

        Path out = dir.resolve("out");
        StringWriter errors = new StringWriter();
        int exit = ToolProvider.findFirst("javac").orElseThrow().run(new PrintWriter(System.out), new PrintWriter(errors, true),
                "-d", out.toString(), "--module-source-path", src.toString(), "--module", "com.atlas.engine,com.atlas.app");
        System.out.println("javac exit code: " + exit + errors);

        String java = Path.of(System.getProperty("java.home"), "bin", "java").toString();
        Process p = new ProcessBuilder(java, "--module-path", out.toString(), "--module", "com.atlas.app/com.atlas.app.App")
                .redirectErrorStream(true).start();
        new String(p.getInputStream().readAllBytes()).lines()
                .filter(l -> !l.startsWith("Picked up")).forEach(System.out::println);
        p.waitFor();
    }
}` },
        output: R`
javac exit code: 0
ran 'hello' in com.atlas.engine
app module: com.atlas.app`,
        works: `<p>javac compiles two modules from a module source path. The app module requires the engine module and calls a class in its exported <code>api</code> package, which is allowed; the exported class itself uses the internal package freely, because encapsulation applies between modules, not within one. At run time each class reports the named module it belongs to.</p>`,
        steps: [
          "javac compiles each <code>module-info.java</code> into a <code>module-info.class</code> descriptor and builds a module graph from the <code>requires</code> clauses.",
          "For each reference to a type, javac checks <b>readability</b> (does this module require the other one?) and <b>accessibility</b> (is the type public and its package exported to this module?).",
          "At startup, <code>java --module-path</code> resolves the graph from the root module, failing immediately if a required module is missing or two modules export the same package.",
          "The JVM enforces the same rules at run time, including for reflection: <code>setAccessible(true)</code> on a member in a package that is not opened throws <code>InaccessibleObjectException</code>.",
        ],
        breaks: { t: "Using a package the module does not export", lang: "java", code: R`
import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    static void write(Path root, String file, String content) throws Exception {
        Path p = root.resolve(file);
        Files.createDirectories(p.getParent());
        Files.writeString(p, content);
    }

    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("jpms");
        Path src = dir.resolve("src");
        write(src, "com.atlas.engine/module-info.java", "module com.atlas.engine { exports com.atlas.engine.api; }");
        write(src, "com.atlas.engine/com/atlas/engine/api/Engine.java",
              "package com.atlas.engine.api; public class Engine { }");
        write(src, "com.atlas.engine/com/atlas/engine/internal/Kernel.java",
              "package com.atlas.engine.internal; public class Kernel { public static String exec(String p) { return p; } }");
        write(src, "com.atlas.app/module-info.java", "module com.atlas.app { requires com.atlas.engine; }");
        write(src, "com.atlas.app/com/atlas/app/App.java",
              "package com.atlas.app; public class App { public static void main(String[] a) { System.out.println(com.atlas.engine.internal.Kernel.exec(\"x\")); } }");

        StringWriter errors = new StringWriter();
        int exit = ToolProvider.findFirst("javac").orElseThrow().run(new PrintWriter(System.out), new PrintWriter(errors, true),
                "-d", dir.resolve("out").toString(), "--module-source-path", src.toString(), "--module", "com.atlas.engine,com.atlas.app");
        System.out.println("javac exit code: " + exit);
        System.out.println(errors.toString().replace(src.toString(), "src"));
    }
}`, error: R`
src/com.atlas.app/com/atlas/app/App.java:1: error: package com.atlas.engine.internal is not visible
  (package com.atlas.engine.internal is declared in module com.atlas.engine, which does not export it)`,
          why: `<p><code>Kernel</code> is a public class, so on the classpath this would compile. In a module, javac also checks that its package is exported to the reading module (step 2). <code>com.atlas.engine.internal</code> is not, so the package is not visible from <code>com.atlas.app</code> at all. This is strong encapsulation: a library can keep public helper classes that no other module may depend on.</p>`,
          fix: R`
import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.spi.ToolProvider;

public class Main {
    static void write(Path root, String file, String content) throws Exception {
        Path p = root.resolve(file);
        Files.createDirectories(p.getParent());
        Files.writeString(p, content);
    }

    public static void main(String[] args) throws Exception {
        Path dir = Files.createTempDirectory("jpms");
        Path src = dir.resolve("src");
        write(src, "com.atlas.engine/module-info.java", "module com.atlas.engine { exports com.atlas.engine.api; }");
        write(src, "com.atlas.engine/com/atlas/engine/api/Engine.java",
              "package com.atlas.engine.api; public class Engine { public static String run(String p) { return com.atlas.engine.internal.Kernel.exec(p); } }");
        write(src, "com.atlas.engine/com/atlas/engine/internal/Kernel.java",
              "package com.atlas.engine.internal; public class Kernel { public static String exec(String p) { return p; } }");
        write(src, "com.atlas.app/module-info.java", "module com.atlas.app { requires com.atlas.engine; }");
        write(src, "com.atlas.app/com/atlas/app/App.java",
              "package com.atlas.app; public class App { public static void main(String[] a) { System.out.println(com.atlas.engine.api.Engine.run(\"x\")); } }");

        StringWriter errors = new StringWriter();
        int exit = ToolProvider.findFirst("javac").orElseThrow().run(new PrintWriter(System.out), new PrintWriter(errors, true),
                "-d", dir.resolve("out").toString(), "--module-source-path", src.toString(), "--module", "com.atlas.engine,com.atlas.app");
        System.out.println("javac exit code: " + exit);      // use the exported API instead
    }
}` } },
    ],
    scenario: `<p>A team building an LLM gateway in Java sets up the project with Gradle, Java 21 and a version catalog. CI runs <code>./gradlew build</code> on every pull request: compile with <code>-Werror</code>, JUnit 5 unit tests with AssertJ, and integration tests against a real database in containers. One morning production fails with <code>NoSuchMethodError</code> in the HTTP client library after an unrelated upgrade; <code>gradle dependencies</code> shows a transitive dependency forcing a different major version of a shared library, and a platform constraint pins it. The service talks to models through its own <code>ModelClient</code> interface with adapters per vendor, so unit tests use Mockito mocks, and contract tests replay recorded HTTP responses. The build produces a Spring Boot jar packaged into a layered container image, and <code>jdeps</code> plus <code>jlink</code> keep the runtime image small.</p>`,
    pitfalls: [
      "Letting transitive dependencies choose library versions; pin them with dependencyManagement, a BOM or a Gradle platform, and read the dependency tree.",
      "Using the Java <code>assert</code> statement in tests: it is disabled unless the JVM runs with <code>-ea</code>.",
      "Tests that depend on execution order, wall-clock time, randomness, the network or shared static state.",
      "Over-mocking: verifying every internal call couples tests to implementation and makes refactoring painful.",
      "Putting test libraries in compile scope, so they ship in the production artefact.",
      "Expecting <code>java -jar</code> to honour <code>-cp</code>, or shipping a thin jar without its dependencies.",
      "Modularising an application without <code>opens</code> for packages that reflection-based frameworks need.",
    ],
    why: [
      ["Why do version conflicts fail at run time instead of compile time?", "javac only records symbolic references to methods and classes. The class loaded at run time comes from whatever version is on the runtime classpath, and the mismatch is discovered only when the JVM resolves the reference."],
      ["Why does JUnit create a new test instance per test method?", "So that tests cannot share state through instance fields, which keeps them independent and allows them to run in any order or in parallel."],
      ["Why depend on your own small interfaces instead of vendor SDK classes?", "It gives a seam where tests can substitute a stub, and it isolates the rest of the code from vendor API changes; switching model providers becomes a new adapter, not a rewrite."],
    ],
    recall: [
      ["Name Maven's main lifecycle phases in order.", "validate, compile, test, package, verify, install, deploy."],
      ["What is Maven's dependency mediation rule?", "Nearest definition wins; on equal depth, the first declared wins."],
      ["What does the provided scope mean?", "Needed to compile, but supplied by the runtime environment, so it is not packaged."],
      ["What makes a jar executable with java -jar?", "A Main-Class entry in META-INF/MANIFEST.MF."],
      ["What can JDK dynamic proxies implement?", "Only interfaces."],
      ["What does exports do in module-info.java?", "Makes a package's public types accessible to other modules that read this module."],
    ],
    quiz: [
      { q: "Your app was compiled against library 2.0, but 1.0 is first on the runtime classpath. A method added in 2.0 is called. What happens?", choices: ["A compile error", "NoSuchMethodError when the call is first resolved", "The JVM loads 2.0 automatically", "ClassCastException at startup"], answer: 1, explain: "Compilation succeeded against 2.0. At run time the class comes from 1.0, and resolving the missing method throws NoSuchMethodError." },
      { q: "Which Maven scope fits a JDBC driver that your code never references directly?", choices: ["compile", "provided", "runtime", "test"], answer: 2, explain: "runtime puts it on the run and test classpaths but not on the compile classpath, so code cannot accidentally depend on driver classes." },
      { q: "What does this print when run with plain java Main.java?", lang: "java", code: R`
int tokens = 5;
assert tokens > 10 : "too few";
System.out.println("done");`, choices: ["done", "AssertionError: too few", "too few", "It does not compile"], answer: 0, explain: "Assertions are disabled by default, so the assert statement is skipped. Run with -ea to enable it." },
      { q: "In a modular application, a public class lives in a package that its module does not export. Another module requires that module and uses the class. What happens?", choices: ["It works because the class is public", "javac reports that the package is not visible", "It compiles but fails at run time", "It works only through reflection"], answer: 1, explain: "Strong encapsulation: public types are accessible to other modules only if their package is exported. javac rejects the reference." },
    ],
  },
  /* CHAPTERS-END */
);
})();
