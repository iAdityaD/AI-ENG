/* Subject: Spring Boot, part 1 (chapters 1-5). Chapters 6-10 are appended in spring-2.js. */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subject({
  id: "spring-boot", title: "Spring Boot", icon: "Sb", group: "Java & Spring",
  blurb: "Spring Boot 3.5 on Java 21, taught from the container up: inversion of control and the bean lifecycle, auto-configuration, REST APIs with Spring MVC, validation, Spring Data JPA and transactions, Spring Security with JWT, Lombok and MapStruct, Actuator and observability, testing with Testcontainers, and the tools AI-era backends need: caching, Kafka, virtual threads, native images and Spring AI. Every concept shows a working example, what the framework does underneath, and a realistic way it breaks.",
  whyLearn: "Most enterprise backends that an AI feature has to plug into are Spring Boot services: the order system, the document store, the customer API. Retrieval endpoints, embedding pipelines and LLM gateways are increasingly written in Spring Boot too, with Spring AI. Knowing what the container and auto-configuration actually do lets you build these services, read their stack traces and fix them under pressure instead of guessing.",
  outcomes: [
    "Explain inversion of control, the ApplicationContext, bean scopes, the bean lifecycle and why proxies make self-invocation skip @Transactional",
    "Read Spring Boot auto-configuration, write type-safe @ConfigurationProperties and predict which configuration source wins",
    "Build a REST API with validation, RFC 9457 problem details, pagination and an outbound RestClient",
    "Model data with Spring Data JPA, spot and fix N+1 queries, and use transactions, optimistic locking and Flyway correctly",
    "Secure an API with a SecurityFilterChain, BCrypt, JWT bearer tokens and method security, and explain CSRF and CORS precisely",
    "Ship production-ready services with Actuator probes, Prometheus metrics, OpenTelemetry traces and structured logs",
    "Test with slices, MockMvc, @MockitoBean and Testcontainers, and run on virtual threads, Kafka, caches, native images and Spring AI",
  ],
  chapters: [
  /* ------------------------------------------------------------------ 1 */
  {
    id: "spring-core", title: "Spring core: the container, beans and dependency injection",
    lead: "Everything in Spring Boot sits on one idea: a container builds your objects, wires them together and wraps them with extra behaviour. Learn what it does and the rest stops being magic.",
    body: `<p><b>Inversion of control</b> means your classes do not create their collaborators with <code>new</code>; they declare what they need and a <b>container</b> supplies it. In Spring the container is the <code>ApplicationContext</code>. It reads <b>bean definitions</b> (from <code>@Component</code> classes and <code>@Bean</code> methods), creates each object (a <b>bean</b>), injects its dependencies, runs lifecycle callbacks, and may replace it with a <b>proxy</b> that adds transactions, security or caching. <b>Dependency injection</b> is the mechanism: the container passes dependencies in, usually through the constructor.</p>`,
    diagrams: [{ svg: D.flow([{ t: "Bean definitions", s: "@Component, @Bean" }, { t: "BeanFactory post-processors", s: "parse config, placeholders", c: "vio" }, { t: "Instantiate", s: "call constructor", c: "acc" }, { t: "Inject + init", s: "@PostConstruct", c: "acc" }, { t: "BeanPostProcessors", s: "proxies created here", c: "alt" }, { t: "Ready", s: "singleton cache" }]), caption: "What refresh() does for every singleton: definitions first, then objects, then wrapping." }],
    sections: [
      {
        t: "The ApplicationContext builds and wires your objects",
        body: `<p>A <code>@Configuration</code> class with <code>@Bean</code> methods is a recipe book: each method says how to build one bean. You never call the recipes yourself. You hand the class to the container, and it decides the order (a bean is built only after the beans it needs) and keeps one shared instance of each by default (the <b>singleton</b> scope). Spring Boot creates the context for you in <code>SpringApplication.run</code>, but the plain API shows exactly what happens.</p>`,
        code: { title: "A context without Spring Boot", java: R`
package com.example.greet;

import java.time.Clock;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

class GreetingService {
    private final Clock clock;

    GreetingService(Clock clock) {          // the dependency comes in, it is not created here
        this.clock = clock;
    }

    String greet(String name) {
        return "Hello " + name + " (zone " + clock.getZone() + ")";
    }
}

@Configuration
class AppConfig {
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }

    @Bean
    GreetingService greetingService(Clock clock) {   // parameter resolved by type
        return new GreetingService(clock);
    }
}

public class Main {
    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(AppConfig.class)) {
            GreetingService service = ctx.getBean(GreetingService.class);
            System.out.println(service.greet("Ada"));
            System.out.println(service == ctx.getBean(GreetingService.class));
        }
    }
}` },
        output: R`
Hello Ada (zone Z)
true`,
        works: `<p>The container, not <code>main</code>, decides when and how <code>GreetingService</code> is built. Because <code>greetingService</code> declares a <code>Clock</code> parameter, the container builds the <code>clock</code> bean first and passes it in. Both <code>getBean</code> calls return the same object because singletons are cached after creation.</p>`,
        steps: [
          "The constructor registers <code>AppConfig</code> as a bean definition and calls <code>refresh()</code>.",
          "<code>ConfigurationClassPostProcessor</code>, a <code>BeanFactoryPostProcessor</code>, parses <code>AppConfig</code> and registers one <code>BeanDefinition</code> per <code>@Bean</code> method; the bean name is the method name (<code>clock</code>, <code>greetingService</code>).",
          "Because the class is a full <code>@Configuration</code>, it is replaced by a CGLIB subclass so that one <code>@Bean</code> method calling another returns the container's singleton instead of a new object.",
          "<code>preInstantiateSingletons()</code> creates every non-lazy singleton. Creating <code>greetingService</code> needs a <code>Clock</code>, so the container resolves the dependency by type and creates <code>clock</code> first.",
          "Each finished bean is stored in the singleton registry; <code>getBean</code> returns the cached instance.",
          "<code>close()</code> (here through try-with-resources) destroys singletons in reverse dependency order and runs their destroy callbacks.",
        ],
        breaks: {
          t: "Two services that need each other through their constructors",
          lang: "java",
          code: R`
@Service
class BillingService {
    private final InvoiceService invoices;
    BillingService(InvoiceService invoices) { this.invoices = invoices; }
}

@Service
class InvoiceService {
    private final BillingService billing;
    InvoiceService(BillingService billing) { this.billing = billing; }
}`,
          error: R`
***************************
APPLICATION FAILED TO START
***************************

Description:

The dependencies of some of the beans in the application context form a cycle:

┌─────┐
|  billingService defined in file [.../com/example/billing/BillingService.class]
↑     ↓
|  invoiceService defined in file [.../com/example/billing/InvoiceService.class]
└─────┘

Action:

Relying upon circular references is discouraged and they are prohibited by default. Update your application to remove the dependency cycle between beans. As a last resort, it may be possible to break the cycle automatically by setting spring.main.allow-circular-references to true.

(underlying exception: BeanCurrentlyInCreationException: Error creating bean with name 'billingService': Requested bean is currently in creation: Is there an unresolvable circular reference?)`,
          why: `<p>In step 4 the container starts <code>billingService</code>, marks it "currently in creation", and needs an <code>InvoiceService</code> before it can even call the constructor. Building <code>invoiceService</code> needs a <code>BillingService</code>, which is still in creation and has no object yet. With constructor injection there is no half-built object to hand out, so the cycle cannot be resolved, and Spring Boot refuses circular references by default since 2.6. Even the "last resort" property cannot help constructor cycles.</p>`,
          fix: R`
// Move the shared logic into a third bean that both can depend on.
@Service
class InvoiceNumbering {
    String next() { return "INV-" + System.nanoTime(); }
}

@Service
class BillingService {
    private final InvoiceNumbering numbering;
    BillingService(InvoiceNumbering numbering) { this.numbering = numbering; }
}

@Service
class InvoiceService {
    private final InvoiceNumbering numbering;
    InvoiceService(InvoiceNumbering numbering) { this.numbering = numbering; }
}`,
        },
        fact: "Spring Framework 1.0 was released in March 2004. It grew out of the code in Rod Johnson's 2002 book <i>Expert One-on-One J2EE Design and Development</i>, which argued that plain Java objects plus a lightweight container could replace heavyweight EJB 2 components.",
      },
      {
        t: "Stereotypes, @Bean and constructor injection",
        body: `<p>Two ways to register beans: annotate your own classes with a <b>stereotype</b> (<code>@Component</code>, or its specialisations <code>@Service</code>, <code>@Repository</code>, <code>@Controller</code>, <code>@RestController</code>) and let <b>component scanning</b> find them, or write a <code>@Bean</code> method in a <code>@Configuration</code> class for third-party types you cannot annotate (a <code>Clock</code>, an HTTP client, an <code>ObjectMapper</code>). Inject dependencies through the <b>constructor</b> and make the fields <code>final</code>: the object can never exist half-wired, it is trivial to unit test with <code>new</code>, and a cycle fails fast at startup. Since Spring 4.3 a class with a single constructor needs no <code>@Autowired</code> at all.</p>`,
        code: { title: "One interface, one implementation, injected by type", java: R`
package com.example.orders;

import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;

public interface Notifier {
    void send(String to, String message);
}

@Component
class EmailNotifier implements Notifier {
    @Override
    public void send(String to, String message) {
        System.out.println("email to " + to + ": " + message);
    }
}

@Service
public class OrderService {
    private final Notifier notifier;
    private final OrderRepository repository;

    public OrderService(Notifier notifier, OrderRepository repository) {
        this.notifier = notifier;
        this.repository = repository;
    }

    public void place(Order order) {
        repository.save(order);
        notifier.send(order.customerEmail(), "Order " + order.id() + " confirmed");
    }
}` },
        works: `<p>The container sees that <code>OrderService</code> has one constructor and needs a <code>Notifier</code> and an <code>OrderRepository</code>. Exactly one bean of each type exists, so the choice is unambiguous and the constructor is called with them.</p>`,
        steps: [
          "Component scanning walks the package of the <code>@SpringBootApplication</code> class and its sub-packages, reading class files with ASM (without loading them) to find classes annotated or meta-annotated with <code>@Component</code>.",
          "Each match becomes a bean definition named after the class with a lower-case first letter: <code>emailNotifier</code>, <code>orderService</code>.",
          "For the single constructor, the container builds a dependency descriptor per parameter and asks the bean factory for all beans assignable to that type.",
          "With one candidate it is used. With several, Spring narrows them: a <code>@Qualifier</code> filters first, then a bean marked <code>@Primary</code> wins, then the highest <code>@Priority</code>, then a bean whose name equals the parameter name.",
          "If still more than one candidate remains, startup fails with <code>NoUniqueBeanDefinitionException</code>.",
        ],
        breaks: {
          t: "A second implementation makes injection ambiguous",
          lang: "java",
          code: R`
@Component
class SmsNotifier implements Notifier {
    @Override
    public void send(String to, String message) { /* call SMS gateway */ }
}
// OrderService is unchanged: public OrderService(Notifier notifier, ...)`,
          error: R`
***************************
APPLICATION FAILED TO START
***************************

Description:

Parameter 0 of constructor in com.example.orders.OrderService required a single bean, but 2 were found:
	- emailNotifier: defined in file [.../com/example/orders/EmailNotifier.class]
	- smsNotifier: defined in file [.../com/example/orders/SmsNotifier.class]

(underlying exception: NoUniqueBeanDefinitionException: No qualifying bean of type 'com.example.orders.Notifier' available: expected single matching bean but found 2: emailNotifier,smsNotifier)`,
          why: `<p>In step 4 there are now two candidates for <code>Notifier</code>. There is no qualifier, no <code>@Primary</code>, no <code>@Priority</code>, and the parameter is called <code>notifier</code>, which matches neither bean name. Step 5 therefore fails. Spring cannot guess which channel you meant.</p>`,
          fix: R`
// Option 1: say which one you want.
public OrderService(@Qualifier("smsNotifier") Notifier notifier, OrderRepository repository) { ... }

// Option 2: make one the default.
@Primary
@Component
class EmailNotifier implements Notifier { ... }

// Option 3: you really want all of them.
public OrderService(List<Notifier> notifiers, OrderRepository repository) { ... }`,
        },
        tip: "Use <code>@Bean</code> for classes you do not own and stereotypes for your own. A <code>@Configuration</code> class is itself a bean, which is why its <code>@Bean</code> methods can take other beans as parameters.",
      },
      {
        t: "The bean lifecycle and BeanPostProcessors",
        body: `<p>Every bean goes through the same sequence: <b>instantiate</b> (call the constructor), <b>populate</b> (field and setter injection), <b>Aware callbacks</b> (for example <code>BeanNameAware</code>), <b>initialise</b> (<code>@PostConstruct</code>, then <code>InitializingBean.afterPropertiesSet</code>, then a custom init method), and finally <b>post-process after initialisation</b>, the hook where Spring swaps the bean for a proxy. On shutdown it runs <code>@PreDestroy</code> and <code>DisposableBean.destroy</code>. A <code>BeanPostProcessor</code> is a special bean that sees every other bean pass through, which is how frameworks add behaviour without you writing any code.</p>`,
        diagram: D.flow([{ t: "Constructor" }, { t: "Inject fields", s: "setters, @Autowired" }, { t: "@PostConstruct", c: "acc" }, { t: "afterPropertiesSet", c: "acc" }, { t: "post-process after", s: "maybe a proxy", c: "alt" }, { t: "@PreDestroy", s: "on close", c: "vio" }]),
        caption: "The order is fixed. A proxy, if any, is created at the end, after your init code has run on the raw object.",
        code: { title: "Watching the lifecycle", java: R`
package com.example.ai;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
class ModelRegistry implements InitializingBean {
    private final Map<String, String> models = new HashMap<>();

    ModelRegistry() { System.out.println("1. constructor"); }

    @PostConstruct
    void load() {
        models.put("default", "gpt-small");
        System.out.println("2. @PostConstruct loaded " + models.size() + " model");
    }

    @Override
    public void afterPropertiesSet() { System.out.println("3. afterPropertiesSet"); }

    @PreDestroy
    void shutdown() { System.out.println("6. @PreDestroy"); }

    String defaultModel() { return models.get("default"); }
}

@Component
class AuditPostProcessor implements BeanPostProcessor {
    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) {
        if (bean instanceof ModelRegistry) {
            System.out.println("4. postProcessAfterInitialization(" + beanName + ")");
        }
        return bean;   // a framework would return a proxy here
    }
}

@Component
class Startup {
    private final ModelRegistry registry;
    Startup(ModelRegistry registry) { this.registry = registry; }

    @EventListener(ApplicationReadyEvent.class)
    void ready() { System.out.println("5. ready, default model = " + registry.defaultModel()); }
}` },
        output: R`
1. constructor
2. @PostConstruct loaded 1 model
3. afterPropertiesSet
4. postProcessAfterInitialization(modelRegistry)
5. ready, default model = gpt-small
6. @PreDestroy`,
        works: `<p>Each callback runs at a fixed point. <code>@PostConstruct</code> is the right place for set-up that needs injected dependencies, because injection has finished by then. Line 6 appears when the application shuts down (Ctrl+C or <code>context.close()</code>).</p>`,
        steps: [
          "Bean post-processors are registered first, because they must see every other bean. <code>CommonAnnotationBeanPostProcessor</code> (which handles <code>@PostConstruct</code> and <code>@PreDestroy</code>) and <code>AutowiredAnnotationBeanPostProcessor</code> (which handles <code>@Autowired</code> and <code>@Value</code>) are among them.",
          "<code>createBean</code> calls the constructor, then <code>populateBean</code> injects fields and setters.",
          "<code>initializeBean</code> runs Aware callbacks, then every post-processor's <code>postProcessBeforeInitialization</code> (this is where <code>@PostConstruct</code> fires), then <code>afterPropertiesSet</code> and any init method.",
          "Every post-processor's <code>postProcessAfterInitialization</code> runs next. Whatever object it returns is what the container stores and injects, so returning a proxy here silently wraps the bean.",
          "When the context closes, destruction callbacks run in reverse order of creation.",
        ],
        breaks: {
          t: "Using an injected field inside the constructor",
          lang: "java",
          code: R`
@Service
class PromptService {
    @Autowired
    private ModelRegistry registry;      // field injection
    private final String model;

    PromptService() {
        this.model = registry.defaultModel();   // registry is still null here
    }
}`,
          error: R`
org.springframework.beans.factory.BeanCreationException: Error creating bean with name 'promptService' defined in file [.../com/example/ai/PromptService.class]: Failed to instantiate [com.example.ai.PromptService]: Constructor threw exception
Caused by: java.lang.NullPointerException: Cannot invoke "com.example.ai.ModelRegistry.defaultModel()" because "this.registry" is null`,
          why: `<p>Step 2: the constructor runs first, and field injection happens afterwards in <code>populateBean</code>. While the constructor executes, <code>registry</code> is still <code>null</code>. Java's helpful NullPointerException message tells you exactly which field was null.</p>`,
          fix: R`
@Service
class PromptService {
    private final String model;

    PromptService(ModelRegistry registry) {     // constructor injection: available immediately
        this.model = registry.defaultModel();
    }
}`,
        },
      },
      {
        t: "Bean scopes: singleton, prototype and web scopes",
        body: `<p>A <b>scope</b> controls how many instances of a bean exist. <b>singleton</b> (the default): one per container, shared by everyone, so it must be stateless or thread-safe. <b>prototype</b>: a new instance every time one is requested from the container. Web applications add <b>request</b> (one per HTTP request), <b>session</b> (one per HTTP session) and <b>application</b> (one per <code>ServletContext</code>). The key subtlety is <i>when</i> "requested" happens: a dependency is resolved once, when the bean that needs it is built.</p>`,
        code: { title: "Prototype means a fresh object per lookup", java: R`
package com.example.chat;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.config.ConfigurableBeanFactory;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;

@Component
@Scope(ConfigurableBeanFactory.SCOPE_PROTOTYPE)
class ConversationBuffer {
    private static final AtomicInteger COUNTER = new AtomicInteger();
    final int id = COUNTER.incrementAndGet();
    final List<String> messages = new ArrayList<>();
}

// somewhere with access to the context:
ConversationBuffer a = ctx.getBean(ConversationBuffer.class);
ConversationBuffer b = ctx.getBean(ConversationBuffer.class);
System.out.println("a=" + a.id + " b=" + b.id + " same=" + (a == b));` },
        output: R`
a=1 b=2 same=false`,
        works: `<p>For a prototype bean the container does not cache the instance. Each <code>getBean</code> runs the whole creation sequence again and hands back a new object. The container also does not track prototypes after creation, so it never calls their <code>@PreDestroy</code> methods.</p>`,
        steps: [
          "<code>getBean</code> looks up the definition and checks its scope.",
          "Singleton: return the cached instance from the singleton registry, creating it once if needed.",
          "Prototype: run instantiate, inject and initialise again and return the new object without caching it.",
          "Request or session: the instance is stored in the current request or session attributes; injected references are scoped proxies that look up the right instance on every method call.",
        ],
        breaks: {
          t: "Injecting a prototype into a singleton",
          lang: "java",
          code: R`
@Service
class ChatService {                       // singleton
    private final ConversationBuffer buffer;
    ChatService(ConversationBuffer buffer) { this.buffer = buffer; }

    String handle(String user, String message) {
        buffer.messages.add(user + ": " + message);
        return "buffer " + buffer.id + " now holds " + buffer.messages.size() + " messages";
    }
}
// two different users call handle(...)`,
          error: R`
buffer 1 now holds 1 messages
buffer 1 now holds 2 messages      <- the second user sees the first user's history`,
          why: `<p>The prototype was requested exactly once, when the singleton <code>ChatService</code> was built and its constructor needed a <code>ConversationBuffer</code>. From then on the singleton holds that one object forever, so every request shares it. The prototype scope only creates a new instance per <i>lookup</i>, and there was only one lookup. On a multi-threaded server this also becomes a data race on an <code>ArrayList</code>.</p>`,
          fix: R`
@Service
class ChatService {
    private final ObjectProvider<ConversationBuffer> buffers;
    ChatService(ObjectProvider<ConversationBuffer> buffers) { this.buffers = buffers; }

    String handle(String user, String message) {
        ConversationBuffer buffer = buffers.getObject();   // a new lookup, so a new instance
        buffer.messages.add(user + ": " + message);
        return "buffer " + buffer.id + " now holds " + buffer.messages.size() + " messages";
    }
}
// In practice, conversation state belongs in a store (Redis, a database), not in beans.`,
        },
      },
      {
        t: "Proxies, and why self-invocation bypasses @Transactional",
        body: `<p>Annotations such as <code>@Transactional</code>, <code>@Cacheable</code>, <code>@Async</code> and <code>@PreAuthorize</code> do nothing by themselves. Spring implements them with <b>AOP proxies</b>: at the end of the lifecycle a post-processor wraps the bean in a generated subclass (CGLIB, the Spring Boot default) or a JDK dynamic proxy. Callers receive the proxy; the proxy runs the extra behaviour (begin a transaction) and then calls your real method. The consequence: the behaviour only applies to calls that <b>go through the proxy</b>. A call from one method to another on <code>this</code> never touches the proxy.</p>`,
        diagram: D.flow([{ t: "Controller", s: "holds a reference" }, { t: "Proxy", s: "TransactionInterceptor", c: "alt" }, { t: "Target bean", s: "your code", c: "acc" }, { t: "this.saveOne()", s: "no proxy here", c: "vio" }]),
        caption: "Only calls that enter through the proxy get a transaction. Calls on this stay inside the target object.",
        code: { title: "Called from another bean: the transaction is active", java: R`
package com.example.ingest;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class IngestService {
    private final DocumentRepository repository;

    public IngestService(DocumentRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void saveOne(String text) {
        System.out.println("tx active: " + TransactionSynchronizationManager.isActualTransactionActive());
        repository.save(new Document(text));
    }
}

// In a controller (another bean):
ingestService.saveOne("Refunds are processed within 14 days.");` },
        output: R`
tx active: true`,
        works: `<p>The controller's <code>ingestService</code> field holds the proxy, not the raw object. The call enters the proxy's <code>TransactionInterceptor</code>, which opens a transaction and binds it to the current thread before delegating, so the check inside the method sees an active transaction.</p>`,
        steps: [
          "At startup the auto-proxy creator (a <code>BeanPostProcessor</code>) checks each bean in <code>postProcessAfterInitialization</code> for methods matched by an advisor, for example the transaction advisor that looks for <code>@Transactional</code>.",
          "If any method matches, it creates a proxy class that extends <code>IngestService</code> (CGLIB, because Spring Boot sets <code>spring.aop.proxy-target-class=true</code> by default) and registers the proxy as the bean.",
          "Every other bean that depends on <code>IngestService</code> is injected with the proxy.",
          "On <code>proxy.saveOne(...)</code> the interceptor asks the <code>PlatformTransactionManager</code> for a transaction, calls the target method, then commits, or rolls back on a runtime exception.",
          "Inside the target, <code>this</code> refers to the raw object, so <code>this.saveOne(...)</code> is an ordinary Java call that skips step 4. Private methods are never intercepted either, because a subclass proxy cannot override them.",
        ],
        breaks: {
          t: "Calling the @Transactional method from inside the same class",
          lang: "java",
          code: R`
@Service
public class IngestService {
    ...
    public void ingestAll(List<String> texts) {      // not transactional
        for (String text : texts) {
            saveOne(text);                            // this.saveOne(...): skips the proxy
        }
    }

    @Transactional
    public void saveOne(String text) { ... }
}`,
          error: R`
tx active: false
tx active: false
tx active: false
(no error: each repository.save commits on its own, so a failure on the third text leaves the first two saved)`,
          why: `<p>The controller enters through the proxy, but into <code>ingestAll</code>, which has no annotation, so no transaction starts. The inner <code>saveOne</code> calls happen on <code>this</code> (step 5), so the interceptor never runs. The only transactions are the short ones that Spring Data's <code>save</code> opens itself, one per row. Nothing fails loudly; you only notice when a batch is half-written.</p>`,
          fix: R`
@Service
public class IngestService {
    @Transactional                    // the entry point goes through the proxy: one transaction for all
    public void ingestAll(List<String> texts) {
        for (String text : texts) {
            repository.save(new Document(text));
        }
    }
}
// Or move saveOne into a separate bean and call it through that bean's proxy.`,
        },
        warn: "The same rule applies to <code>@Cacheable</code>, <code>@Async</code>, <code>@Retryable</code> and <code>@PreAuthorize</code>. If an annotation seems to be ignored, first check whether the call actually went through another bean.",
      },
      {
        t: "Profiles and the Environment",
        body: `<p>A <b>profile</b> is a named switch for parts of the configuration. Beans annotated with <code>@Profile("dev")</code> are only registered when the <code>dev</code> profile is active, and <code>application-dev.yml</code> is only loaded then. You activate profiles with <code>spring.profiles.active</code>, usually set from outside the jar (an environment variable <code>SPRING_PROFILES_ACTIVE=prod</code> in the container, or <code>--spring.profiles.active=prod</code>). All configuration, from every source, ends up in one <code>Environment</code> object that beans can read.</p>`,
        code: { title: "Different storage per environment", java: R`
package com.example.storage;

public interface BlobStorage {
    void put(String key, byte[] data);
}

@Component
@Profile("dev")
class LocalDiskStorage implements BlobStorage {
    public void put(String key, byte[] data) { /* write to ./data */ }
}

@Component
@Profile("prod")
class S3Storage implements BlobStorage {
    public void put(String key, byte[] data) { /* call S3 */ }
}`, yml: R`
# application.yml (shared defaults)
spring:
  application:
    name: docs-api
  profiles:
    active: dev            # a sensible local default; production overrides it
# application-prod.yml holds the production-only settings` },
        output: R`
INFO 4242 --- [docs-api] [           main] com.example.docs.DocsApiApplication      : The following 1 profile is active: "dev"`,
        works: `<p>With <code>dev</code> active, only <code>LocalDiskStorage</code> passes its <code>@Profile</code> condition, so exactly one <code>BlobStorage</code> bean exists and injection by type succeeds. In production the environment variable switches to <code>prod</code> and only <code>S3Storage</code> is registered.</p>`,
        steps: [
          "Before the context is created, <code>SpringApplication</code> builds the <code>Environment</code>: command-line arguments, environment variables, system properties and the <code>application.yml</code> files.",
          "It resolves <code>spring.profiles.active</code> from those sources, then loads the matching <code>application-{profile}.yml</code> files on top.",
          "During component scanning, <code>@Profile</code> is evaluated as a condition: a class whose profiles are not active never becomes a bean definition.",
          "If no profile is set, the profile named <code>default</code> is active, and Spring Boot logs that it fell back to it.",
        ],
        breaks: {
          t: "A typo in the property name activates nothing",
          lang: "yml",
          code: R`
spring:
  profile:            # should be "profiles"
    active: dev`,
          error: R`
INFO ... : No active profile set, falling back to 1 default profile: "default"
...
Description:

Parameter 0 of constructor in com.example.reports.ReportService required a bean of type 'com.example.storage.BlobStorage' that could not be found.

Action:

Consider defining a bean of type 'com.example.storage.BlobStorage' in your configuration.`,
          why: `<p><code>spring.profile.active</code> is just an unknown key, and unknown keys are ignored. In step 2 no profile is found, so only <code>default</code> is active. In step 3 both storage classes fail their <code>@Profile</code> check, no <code>BlobStorage</code> bean exists, and the first bean that needs one fails. The INFO line at the top is the clue.</p>`,
          fix: R`
spring:
  profiles:
    active: dev
# and in production: SPRING_PROFILES_ACTIVE=prod
# Optional safety net: @Profile("!prod") on the local implementation makes it the fallback everywhere except prod.`,
        },
        tip: "Keep secrets out of <code>application-prod.yml</code> in the repository. Profiles choose behaviour; secrets come from environment variables or a secret manager at runtime.",
      },
    ],
    scenario: `<p>A fintech team's document service starts failing after a colleague adds an <code>SmsNotifier</code> for two-factor codes: every deployment dies with "required a single bean, but 2 were found". The fix takes a minute once you know the resolution rules (they mark the email notifier <code>@Primary</code> and inject the SMS one by qualifier where needed). The same week, an audit finds that a nightly import writes half of a batch when a row fails: the <code>@Transactional</code> method was being called from inside its own class. Moving the annotation to the public entry point makes the import all-or-nothing.</p>`,
    pitfalls: [
      "Field injection with <code>@Autowired</code> on private fields: hides dependencies, breaks unit tests and is null inside the constructor.",
      "Storing per-request or per-user data in fields of a singleton bean, which is shared by every thread.",
      "Expecting <code>@Transactional</code>, <code>@Cacheable</code> or <code>@Async</code> to work on private methods or on calls through <code>this</code>.",
      "Injecting a prototype bean into a singleton and expecting a new instance per call.",
      "Fixing a circular dependency with <code>spring.main.allow-circular-references=true</code> instead of extracting the shared logic.",
      "Activating profiles inside the jar in a way that production cannot override, or putting secrets in profile files.",
    ],
    why: [
      ["Why does Spring prefer constructor injection?", "Dependencies are explicit and final, the object is never half-built, tests can call the constructor directly, and cycles fail at startup instead of hiding."],
      ["Why does self-invocation bypass @Transactional?", "Transactions are added by a proxy around the bean. A call on this goes straight to the target object and never passes through the proxy's interceptor."],
      ["Why is @Configuration enhanced with CGLIB?", "So that a @Bean method calling another @Bean method gets the container's singleton instead of constructing a second instance."],
    ],
    recall: [
      ["What is a bean?", "An object created, wired and managed by the Spring container."],
      ["Name the default scope and one alternative.", "Singleton (one per container); prototype creates a new instance per lookup. Web apps add request, session and application."],
      ["In what order do constructor, field injection and @PostConstruct run?", "Constructor, then field/setter injection, then @PostConstruct."],
      ["At which lifecycle step are AOP proxies created?", "In BeanPostProcessor.postProcessAfterInitialization, after init callbacks."],
      ["How does Spring choose between two beans of the same type?", "@Qualifier filters, then @Primary, then highest @Priority, then a bean whose name matches the parameter name; otherwise NoUniqueBeanDefinitionException."],
      ["How do you activate a profile in production?", "SPRING_PROFILES_ACTIVE environment variable or --spring.profiles.active=prod."],
    ],
    quiz: [
      { q: "OrderService has one constructor taking a Notifier. Two @Component classes implement Notifier and neither is @Primary. The parameter is named notifier. What happens at startup?", choices: ["Spring injects the first one it scanned", "Startup fails with NoUniqueBeanDefinitionException", "Spring injects a proxy that calls both", "Spring injects null and logs a warning"], answer: 1, explain: "With two candidates and no qualifier, @Primary, @Priority or matching parameter name, Spring refuses to guess and fails with NoUniqueBeanDefinitionException." },
      { q: "What does this print when the controller calls process()?", code: R`
@Service
class Jobs {
    public void process() { step(); }

    @Transactional
    public void step() {
        System.out.println(TransactionSynchronizationManager.isActualTransactionActive());
    }
}`, lang: "java", choices: ["true", "false", "It throws IllegalStateException", "It depends on the database"], answer: 1, explain: "The controller enters the proxy through process(), which is not transactional. step() is called on this, so the transaction interceptor never runs." },
      { q: "A prototype-scoped bean is injected through the constructor of a singleton. How many prototype instances does the singleton use over its lifetime?", choices: ["One per method call", "One per thread", "Exactly one", "One per HTTP request"], answer: 2, explain: "The dependency is resolved once, when the singleton is created. Use ObjectProvider.getObject() to look up a new instance each time." },
      { q: "Which lifecycle hook is the right place to use injected dependencies for set-up work?", choices: ["The no-argument constructor with field injection", "A static initialiser", "A @PostConstruct method (or constructor injection)", "finalize()"], answer: 2, explain: "Field injection happens after the constructor. By the time @PostConstruct runs, all dependencies are injected. Constructor injection makes them available even earlier." },
    ],
  },
  /* ------------------------------------------------------------------ 2 */
  {
    id: "boot-fundamentals", title: "Spring Boot fundamentals: starters, auto-configuration and configuration",
    lead: "Spring Boot is Spring plus opinions: curated dependencies, configuration that switches on when a library is present, and one executable jar. Here is how each opinion works and how to override it.",
    body: `<p>Plain Spring needs you to declare a <code>DataSource</code>, a transaction manager, a web server and dozens of other beans. <b>Spring Boot</b> adds three things on top. <b>Starters</b> are dependency bundles with tested versions. <b>Auto-configuration</b> contributes default beans when it sees a library on the classpath and you have not defined your own. <b>Externalised configuration</b> lets you change behaviour with properties instead of code. The result runs as a single executable jar with an embedded server.</p>`,
    sections: [
      {
        t: "Starters, dependency management and the popular dependencies",
        body: `<p>A starter such as <code>spring-boot-starter-web</code> is an almost empty jar whose only job is to pull in a coherent set of libraries (Spring MVC, Jackson, embedded Tomcat, logging). The <code>spring-boot-starter-parent</code> (or the <code>spring-boot-dependencies</code> BOM) manages the versions of hundreds of libraries, so you omit <code>&lt;version&gt;</code> for anything Boot manages. The dependencies you will meet in almost every industry service:</p>
<table><thead><tr><th>Dependency</th><th>Maven coordinates</th><th>What it gives you</th></tr></thead><tbody>
<tr><td>Web</td><td><code>org.springframework.boot:spring-boot-starter-web</code></td><td>Spring MVC, Jackson JSON, embedded Tomcat</td></tr>
<tr><td>Data JPA</td><td><code>org.springframework.boot:spring-boot-starter-data-jpa</code></td><td>Hibernate, Spring Data repositories, HikariCP pool, transactions</td></tr>
<tr><td>Validation</td><td><code>org.springframework.boot:spring-boot-starter-validation</code></td><td>Jakarta Bean Validation with Hibernate Validator</td></tr>
<tr><td>Security</td><td><code>org.springframework.boot:spring-boot-starter-security</code></td><td>Spring Security filter chain, authentication, authorization</td></tr>
<tr><td>OAuth2 Resource Server</td><td><code>org.springframework.boot:spring-boot-starter-oauth2-resource-server</code></td><td>Validates JWT bearer tokens from an identity provider</td></tr>
<tr><td>Actuator</td><td><code>org.springframework.boot:spring-boot-starter-actuator</code></td><td>Health, metrics, info and other operational endpoints</td></tr>
<tr><td>Lombok</td><td><code>org.projectlombok:lombok</code> (optional)</td><td>Compile-time generation of getters, constructors, builders, loggers</td></tr>
<tr><td>DevTools</td><td><code>org.springframework.boot:spring-boot-devtools</code> (optional, runtime)</td><td>Automatic restart and LiveReload during development</td></tr>
<tr><td>PostgreSQL driver</td><td><code>org.postgresql:postgresql</code> (runtime)</td><td>JDBC driver for PostgreSQL</td></tr>
<tr><td>Flyway</td><td><code>org.flywaydb:flyway-core</code> + <code>org.flywaydb:flyway-database-postgresql</code></td><td>Versioned SQL schema migrations run at startup</td></tr>
<tr><td>H2</td><td><code>com.h2database:h2</code> (runtime)</td><td>In-memory database for demos and quick tests</td></tr>
<tr><td>springdoc-openapi</td><td><code>org.springdoc:springdoc-openapi-starter-webmvc-ui</code></td><td>OpenAPI document and Swagger UI from your controllers (version not managed by Boot)</td></tr>
<tr><td>MapStruct</td><td><code>org.mapstruct:mapstruct</code> + <code>mapstruct-processor</code></td><td>Compile-time generated DTO mappers (version not managed by Boot)</td></tr>
<tr><td>Testcontainers</td><td><code>org.springframework.boot:spring-boot-testcontainers</code>, <code>org.testcontainers:postgresql</code></td><td>Real databases and brokers in Docker for tests</td></tr>
<tr><td>Cache + Caffeine</td><td><code>org.springframework.boot:spring-boot-starter-cache</code> + <code>com.github.ben-manes.caffeine:caffeine</code></td><td>Annotation-driven caching with a fast in-process cache</td></tr>
<tr><td>Data Redis</td><td><code>org.springframework.boot:spring-boot-starter-data-redis</code></td><td>Redis client (Lettuce), templates, Redis-backed caches</td></tr>
<tr><td>Spring for Apache Kafka</td><td><code>org.springframework.kafka:spring-kafka</code></td><td><code>KafkaTemplate</code> and <code>@KafkaListener</code> (no Boot starter; Boot auto-configures it)</td></tr>
<tr><td>Spring AI</td><td><code>org.springframework.ai:spring-ai-starter-model-openai</code> (plus <code>spring-ai-bom</code>)</td><td><code>ChatClient</code>, embeddings, vector stores for LLM features</td></tr>
<tr><td>Test</td><td><code>org.springframework.boot:spring-boot-starter-test</code> (test)</td><td>JUnit 5, AssertJ, Mockito, Spring Test, MockMvc</td></tr>
</tbody></table>`,
        code: { title: "A typical pom.xml for a database-backed API", xml: R`
<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.5.7</version>   <!-- use the newest 3.5.x patch -->
</parent>

<properties>
    <java.version>21</java.version>
</properties>

<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
        <groupId>org.flywaydb</groupId>
        <artifactId>flyway-core</artifactId>
    </dependency>
    <dependency>
        <groupId>org.flywaydb</groupId>
        <artifactId>flyway-database-postgresql</artifactId>
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-test</artifactId>
        <scope>test</scope>
    </dependency>
</dependencies>` },
        works: `<p>No dependency has a version: the parent imports Boot's dependency management, which pins every managed library to a combination that was tested together. Upgrading Boot upgrades the whole set consistently.</p>`,
        steps: [
          "Maven reads the parent POM, which imports the <code>spring-boot-dependencies</code> BOM into <code>dependencyManagement</code>.",
          "Each dependency without a version gets the version from that BOM.",
          "Each starter's own POM lists its transitive dependencies; the web starter brings <code>spring-webmvc</code>, Jackson, <code>spring-boot-starter-tomcat</code> and the logging starter.",
          "The parent also configures plugins: the compiler with <code>-parameters</code> (so Spring can read parameter names) and <code>spring-boot-maven-plugin</code> to build the executable jar.",
        ],
        breaks: {
          t: "Flyway against PostgreSQL without the database module",
          lang: "xml",
          code: R`
<dependency>
    <groupId>org.flywaydb</groupId>
    <artifactId>flyway-core</artifactId>
</dependency>
<!-- flyway-database-postgresql missing -->`,
          error: R`
org.flywaydb.core.api.FlywayException: Unsupported Database: PostgreSQL 17.2`,
          why: `<p>Since Flyway 10, support for most databases lives in separate modules. <code>flyway-core</code> alone does not know how to talk to PostgreSQL, so when Boot's Flyway auto-configuration runs the migrations at startup, Flyway cannot find a handler for the database it connected to.</p>`,
          fix: R`
<dependency>
    <groupId>org.flywaydb</groupId>
    <artifactId>flyway-core</artifactId>
</dependency>
<dependency>
    <groupId>org.flywaydb</groupId>
    <artifactId>flyway-database-postgresql</artifactId>
</dependency>`,
        },
        tip: "Do not override a managed version unless you must. Mixing versions (for example a newer Hibernate than the one Boot tested) is the classic source of <code>NoSuchMethodError</code> at runtime.",
      },
      {
        t: "@SpringBootApplication and what run() does",
        body: `<p><code>@SpringBootApplication</code> is three annotations in one: <code>@SpringBootConfiguration</code> (this class is a configuration class), <code>@EnableAutoConfiguration</code> (load Boot's conditional defaults) and <code>@ComponentScan</code> (scan this class's package and everything below it). <code>SpringApplication.run</code> then decides the kind of application (servlet, reactive or none) from the classpath, prepares the <code>Environment</code>, creates the context, refreshes it (which starts the embedded web server) and runs any <code>CommandLineRunner</code> beans.</p>`,
        code: { title: "The main class lives in the root package", java: R`
package com.example.docs;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class DocsApiApplication {
    public static void main(String[] args) {
        SpringApplication.run(DocsApiApplication.class, args);
    }
}

// com.example.docs.web.DocumentController      -> scanned
// com.example.docs.service.DocumentService     -> scanned
// com.example.docs.repo.DocumentRepository     -> found by Spring Data` },
        output: R`
INFO ... o.s.b.w.embedded.tomcat.TomcatWebServer  : Tomcat initialized with port 8080 (http)
INFO ... com.example.docs.DocsApiApplication       : Started DocsApiApplication in 1.873 seconds (process running for 2.214)`,
        works: `<p>Every class under <code>com.example.docs</code> is visible to component scanning, and because Spring MVC and Tomcat are on the classpath, Boot creates a servlet web application and starts Tomcat on port 8080.</p>`,
        steps: [
          "<code>WebApplicationType.deduceFromClasspath()</code> sees the servlet API and Spring MVC and chooses a servlet application.",
          "The <code>Environment</code> is prepared from all property sources and active profiles, and the banner is printed.",
          "A <code>ServletWebServerApplicationContext</code> is created and <code>DocsApiApplication</code> is registered as the primary source.",
          "<code>refresh()</code> processes the configuration: component scanning from <code>com.example.docs</code>, then auto-configuration, then creation of all singletons. In <code>onRefresh</code> the embedded Tomcat is created and started.",
          "<code>ApplicationRunner</code> and <code>CommandLineRunner</code> beans run, and <code>ApplicationReadyEvent</code> is published.",
        ],
        breaks: {
          t: "A bean in a package outside the main class's package",
          lang: "java",
          code: R`
package com.example.shared;          // sibling of com.example.docs, not below it

@Component
public class TextChunker { ... }

// com.example.docs.service.IngestService needs a TextChunker`,
          error: R`
Description:

Parameter 0 of constructor in com.example.docs.service.IngestService required a bean of type 'com.example.shared.TextChunker' that could not be found.

Action:

Consider defining a bean of type 'com.example.shared.TextChunker' in your configuration.`,
          why: `<p>Step 4 scans only <code>com.example.docs</code> and its sub-packages. <code>com.example.shared</code> is outside that tree, so <code>TextChunker</code> never becomes a bean definition even though it is annotated.</p>`,
          fix: R`
// Best: put the main class in the common root package, com.example.
// Or widen the scan explicitly:
@SpringBootApplication(scanBasePackages = {"com.example.docs", "com.example.shared"})
public class DocsApiApplication { ... }`,
        },
        fact: "Spring Boot 1.0 was released in April 2014. Its goal, stated in the original announcement, was to let you create stand-alone, production-grade Spring applications that you can \"just run\".",
      },
      {
        t: "Auto-configuration and @Conditional",
        body: `<p>Auto-configuration classes are ordinary <code>@Configuration</code> classes guarded by <b>conditions</b>. <code>@ConditionalOnClass</code> checks that a library is on the classpath, <code>@ConditionalOnMissingBean</code> checks that you have not defined the bean yourself, and <code>@ConditionalOnProperty</code> checks a property. Because auto-configuration is processed <i>after</i> your own configuration, defining your own bean of the same type makes Boot's default <b>back off</b>. That is the whole override mechanism. Starting the app with <code>--debug</code> prints the <b>conditions evaluation report</b>, which says exactly which auto-configurations applied and why.</p>`,
        code: { title: "Writing your own auto-configuration", java: R`
package com.example.llm.autoconfigure;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.web.client.RestClient;

@AutoConfiguration
@ConditionalOnClass(RestClient.class)
@EnableConfigurationProperties(LlmProperties.class)
public class LlmClientAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean          // an application-defined LlmClient wins
    LlmClient llmClient(RestClient.Builder builder, LlmProperties props) {
        return new LlmClient(builder.baseUrl(props.baseUrl()).build(), props.model());
    }
}`, props: R`
# src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
com.example.llm.autoconfigure.LlmClientAutoConfiguration` },
        output: R`
============================
CONDITIONS EVALUATION REPORT
============================

Positive matches:
-----------------

   LlmClientAutoConfiguration matched:
      - @ConditionalOnClass found required class 'org.springframework.web.client.RestClient' (OnClassCondition)

   LlmClientAutoConfiguration#llmClient matched:
      - @ConditionalOnMissingBean (types: com.example.llm.autoconfigure.LlmClient; SearchStrategy: all) did not find any beans (OnBeanCondition)`,
        works: `<p>The imports file lists the class, so Boot considers it. <code>RestClient</code> is present and no <code>LlmClient</code> bean was defined by the application, so both conditions pass and the bean is registered. Any application that adds this jar gets a configured client for free and can still replace it.</p>`,
        steps: [
          "<code>@EnableAutoConfiguration</code> imports <code>AutoConfigurationImportSelector</code>, a <i>deferred</i> import selector, so it runs after all user configuration has been parsed.",
          "It reads every <code>META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports</code> file on the classpath to get the candidate classes (Boot itself contributes well over a hundred).",
          "A fast filter drops candidates whose <code>@ConditionalOnClass</code> classes are missing, using pre-computed metadata so that it does not load those classes.",
          "Remaining classes are parsed like normal configuration; each class-level and method-level condition is evaluated, and only matching beans are registered.",
          "<code>@ConditionalOnMissingBean</code> works because the user's bean definitions already exist at this point: if you declared an <code>LlmClient</code>, Boot's one backs off.",
        ],
        breaks: {
          t: "Registering the auto-configuration the Spring Boot 2 way",
          lang: "props",
          code: R`
# src/main/resources/META-INF/spring.factories
org.springframework.boot.autoconfigure.EnableAutoConfiguration=\
  com.example.llm.autoconfigure.LlmClientAutoConfiguration`,
          error: R`
Description:

Parameter 0 of constructor in com.example.app.AskService required a bean of type 'com.example.llm.autoconfigure.LlmClient' that could not be found.`,
          why: `<p>Spring Boot 3.0 removed support for listing auto-configurations under the <code>EnableAutoConfiguration</code> key in <code>spring.factories</code>. In step 2 Boot only reads the <code>AutoConfiguration.imports</code> files, so this class is never a candidate, no condition is even evaluated, and the bean is simply absent.</p>`,
          fix: R`
# src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
com.example.llm.autoconfigure.LlmClientAutoConfiguration`,
        },
        tip: "When Boot does something you did not ask for, run with <code>--debug</code> (or <code>debug=true</code>) and read the negative and positive matches. It is the fastest way to understand auto-configuration.",
      },
      {
        t: "application.yml and type-safe @ConfigurationProperties",
        body: `<p>Instead of sprinkling <code>@Value</code> strings through the code, bind a whole group of settings to a Java <b>record</b> annotated with <code>@ConfigurationProperties</code>. Boot converts strings to the target types (durations like <code>20s</code>, data sizes like <code>10MB</code>, lists, maps, enums), applies defaults, and with <code>@Validated</code> fails at startup if a value is invalid. Register the class with <code>@ConfigurationPropertiesScan</code> on the main class or <code>@EnableConfigurationProperties</code>.</p>`,
        code: { title: "Binding the AI client settings", java: R`
package com.example.docs.ai;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "app.ai")
public record AiProperties(
        @NotBlank String model,
        @DefaultValue("30s") Duration timeout,
        @Min(1) @Max(8192) int maxTokens,
        List<String> fallbackModels) {
}

// On the main class:
// @SpringBootApplication
// @ConfigurationPropertiesScan
// public class DocsApiApplication { ... }`, yml: R`
app:
  ai:
    model: gpt-small
    timeout: 20s
    max-tokens: 1024
    fallback-models:
      - gpt-mini
      - local-llama` },
        output: R`
AiProperties[model=gpt-small, timeout=PT20S, maxTokens=1024, fallbackModels=[gpt-mini, local-llama]]`,
        works: `<p>Boot matches <code>app.ai.max-tokens</code> to the record component <code>maxTokens</code> (relaxed binding ignores dashes and case), converts <code>20s</code> to a <code>Duration</code>, and calls the record's constructor. Any service can now inject <code>AiProperties</code> and get typed, validated settings.</p>`,
        steps: [
          "<code>@ConfigurationPropertiesScan</code> registers a bean definition for each <code>@ConfigurationProperties</code> class it finds.",
          "For a record (one constructor), Boot uses constructor binding: the <code>Binder</code> looks up each parameter name under the prefix, in relaxed form, across all property sources.",
          "Each string value is converted with Boot's conversion service; <code>Duration</code> accepts simple forms like <code>20s</code> or ISO-8601 like <code>PT20S</code>.",
          "Missing values use <code>@DefaultValue</code> or the type's default (null, 0).",
          "With <code>@Validated</code> and a Bean Validation provider present, the bound object is validated and startup fails on any violation.",
        ],
        breaks: {
          t: "A value that cannot be converted",
          lang: "yml",
          code: R`
app:
  ai:
    model: gpt-small
    timeout: 20 seconds`,
          error: R`
***************************
APPLICATION FAILED TO START
***************************

Description:

Failed to bind properties under 'app.ai.timeout' to java.time.Duration:

    Property: app.ai.timeout
    Value: "20 seconds"
    Origin: class path resource [application.yml] - 4:14
    Reason: failed to convert java.lang.String to java.time.Duration (caused by java.lang.IllegalArgumentException: '20 seconds' is not a valid duration)

Action:

Update your application's configuration`,
          why: `<p>Step 3 fails: <code>20 seconds</code> is neither the simple form (<code>20s</code>) nor ISO-8601. Because binding happens while the context starts, the application stops immediately with the exact file, line and column. That is the point of typed properties: a bad value fails the deployment instead of the first request.</p>`,
          fix: R`
app:
  ai:
    timeout: 20s        # or PT20S`,
        },
      },
      {
        t: "Configuration precedence and relaxed binding",
        body: `<p>The same property can come from many places, and the higher source wins. From highest to lowest, the ones you will use: command-line arguments (<code>--app.ai.model=x</code>), <code>SPRING_APPLICATION_JSON</code>, Java system properties (<code>-Dapp.ai.model=x</code>), OS environment variables, then config files, where a file outside the jar beats one inside the jar and a profile-specific file (<code>application-prod.yml</code>) beats the plain one. In containers you normally override with <b>environment variables</b>, which use a mechanical naming rule: replace dots with underscores, remove dashes, upper-case everything.</p>`,
        code: { title: "Three sources, one winner", yml: R`
# application.yml inside the jar
app:
  ai:
    model: gpt-small
    max-tokens: 1024`, sh: R`
export APP_AI_MODEL=gpt-large          # environment variable: beats application.yml
export APP_AI_MAXTOKENS=4096           # app.ai.max-tokens -> drop the dash -> APP_AI_MAXTOKENS
java -jar docs-api.jar --app.ai.model=gpt-xl   # command line: beats everything above` },
        output: R`
model=gpt-xl maxTokens=4096`,
        works: `<p>All sources are layered into one <code>Environment</code>. For <code>app.ai.model</code> the command-line argument is the highest source, so <code>gpt-xl</code> wins over the environment variable and the file. For <code>max-tokens</code> only the environment variable and the file define it, and the environment variable is higher.</p>`,
        steps: [
          "<code>SpringApplication</code> adds property sources to the <code>Environment</code> in a fixed order, highest priority first.",
          "When a value is requested, sources are searched in that order and the first one that has the key wins.",
          "For environment variables, Boot maps the canonical name <code>app.ai.max-tokens</code> by replacing dots with underscores, removing dashes and upper-casing: <code>APP_AI_MAXTOKENS</code>.",
          "Binding then fills <code>AiProperties</code> with the winning value for each key.",
        ],
        breaks: {
          t: "Treating the dash like a dot in an environment variable",
          lang: "sh",
          code: R`
export APP_AI_MAX_TOKENS=4096
java -jar docs-api.jar`,
          error: R`
model=gpt-small maxTokens=1024     (the variable was silently ignored)`,
          why: `<p>Underscores in an environment variable mean dots, so <code>APP_AI_MAX_TOKENS</code> maps to <code>app.ai.max.tokens</code>, a nested key that nothing binds to (step 3). There is no error because unknown keys are allowed. The file's value 1024 is used.</p>`,
          fix: R`
export APP_AI_MAXTOKENS=4096    # dash removed, not turned into an underscore`,
        },
        tip: "To see where a value came from, enable the Actuator <code>env</code> endpoint in development: it lists each property with its origin and source.",
      },
      {
        t: "The executable jar, Spring Initializr and DevTools",
        body: `<p><b>Spring Initializr</b> (start.spring.io, also built into IntelliJ and VS Code) generates a project with the parent, starters, the Maven wrapper and a main class. <code>./mvnw package</code> then runs <code>spring-boot-maven-plugin</code>, which <b>repackages</b> the normal jar into an executable "fat" jar: your classes in <code>BOOT-INF/classes</code>, every dependency jar unchanged in <code>BOOT-INF/lib</code>, and Boot's launcher at the root. <b>DevTools</b> speeds up the inner loop: it restarts the application in about a second when classes change, using two class loaders so the dependency jars are not reloaded. It is not packaged into the production jar by default.</p>`,
        code: { title: "From zero to a running jar", sh: R`
curl https://start.spring.io/starter.zip \
  -d type=maven-project -d javaVersion=21 \
  -d groupId=com.example -d artifactId=docs-api -d name=docs-api \
  -d dependencies=web,data-jpa,validation,actuator,postgresql,flyway \
  -o docs-api.zip
unzip docs-api.zip -d docs-api && cd docs-api

./mvnw package
unzip -p target/docs-api-0.0.1-SNAPSHOT.jar META-INF/MANIFEST.MF | grep -E 'Main-Class|Start-Class|Spring-Boot-(Classes|Lib)'
java -jar target/docs-api-0.0.1-SNAPSHOT.jar` },
        output: R`
Main-Class: org.springframework.boot.loader.launch.JarLauncher
Start-Class: com.example.docs.DocsApiApplication
Spring-Boot-Classes: BOOT-INF/classes/
Spring-Boot-Lib: BOOT-INF/lib/`,
        works: `<p>The JVM only knows how to run the <code>Main-Class</code> of a jar, and a normal class loader cannot read jars nested inside a jar. So <code>Main-Class</code> points to Boot's <code>JarLauncher</code>, which builds a class loader over <code>BOOT-INF/classes</code> and every jar in <code>BOOT-INF/lib</code>, then calls the <code>main</code> method of <code>Start-Class</code>.</p>`,
        steps: [
          "<code>maven-jar-plugin</code> builds a plain jar of your classes.",
          "<code>spring-boot-maven-plugin</code>'s <code>repackage</code> goal (bound automatically by the parent) rewrites it: classes go to <code>BOOT-INF/classes</code>, dependencies to <code>BOOT-INF/lib</code>, the launcher classes to the root, and a <code>layers.idx</code> for container image layering. The original is kept as <code>.jar.original</code>.",
          "<code>java -jar</code> reads <code>Main-Class</code> and starts <code>JarLauncher</code> (in the <code>org.springframework.boot.loader.launch</code> package since Boot 3.2).",
          "The launcher creates a class loader that can read nested jars and invokes <code>DocsApiApplication.main</code>.",
        ],
        breaks: {
          t: "Building without the Spring Boot plugin",
          lang: "sh",
          code: R`
# pom.xml has no spring-boot-maven-plugin (for example, a hand-written pom without the parent)
./mvnw package
java -jar target/docs-api-0.0.1-SNAPSHOT.jar`,
          error: R`
no main manifest attribute, in target/docs-api-0.0.1-SNAPSHOT.jar`,
          why: `<p>Only step 1 ran. The plain jar has no <code>Main-Class</code> in its manifest and none of the dependencies inside it, so the JVM does not know what to start. Even with a <code>Main-Class</code> it would fail on the first Spring class, because the dependencies are not in the jar.</p>`,
          fix: R`
<build>
    <plugins>
        <plugin>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-maven-plugin</artifactId>
        </plugin>
    </plugins>
</build>`,
        },
        warn: "DevTools disables template caching and enables restarts. It turns itself off when the app is launched with <code>java -jar</code> as a fully packaged application, but never add it as a normal (non-optional) dependency of a production image.",
      },
    ],
    scenario: `<p>A platform team is asked why a new microservice opened a connection to an in-memory database in production. The conditions evaluation report shows the answer: H2 had been added as a compile dependency for a demo, the production <code>SPRING_DATASOURCE_URL</code> variable was misspelled, and with no URL Boot's <code>DataSourceAutoConfiguration</code> happily configured an embedded H2 database. They fix the variable name, move H2 to test scope, and add a <code>@ConfigurationProperties</code> record with <code>@Validated</code> so a missing value fails the deployment instead.</p>`,
    pitfalls: [
      "Putting the main class in a sub-package, so component scanning misses half the application.",
      "Overriding versions of Boot-managed libraries and getting <code>NoSuchMethodError</code> at runtime.",
      "Misspelled property keys or environment variable names: they are ignored silently.",
      "Scattering <code>@Value</code> strings instead of one validated <code>@ConfigurationProperties</code> record.",
      "Forgetting that a profile-specific file beats the plain file, and an outside file beats one in the jar.",
      "Shipping DevTools or H2 as compile-scope dependencies in production images.",
    ],
    why: [
      ["Why does defining my own bean make Boot's default disappear?", "Boot's auto-configured beans are guarded by @ConditionalOnMissingBean, and auto-configuration is processed after user configuration, so it sees your bean and backs off."],
      ["Why does Boot need its own launcher in the jar?", "The JVM's class loader cannot load classes from jars nested inside a jar; JarLauncher provides a class loader that can, then calls your main class."],
      ["Why prefer @ConfigurationProperties over @Value?", "Values are grouped, typed, validated at startup, documented in one record and easy to inject and test."],
    ],
    recall: [
      ["Which three annotations make up @SpringBootApplication?", "@SpringBootConfiguration, @EnableAutoConfiguration and @ComponentScan."],
      ["Where are auto-configuration classes registered in Boot 3?", "In META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports."],
      ["How do you see why an auto-configuration did or did not apply?", "Run with --debug and read the conditions evaluation report."],
      ["What environment variable sets app.ai.max-tokens?", "APP_AI_MAXTOKENS."],
      ["Which wins: a command-line argument or an environment variable?", "The command-line argument."],
      ["What is in BOOT-INF/lib?", "The application's dependency jars, unchanged, nested inside the executable jar."],
    ],
    quiz: [
      { q: "You define your own DataSource @Bean. What does DataSourceAutoConfiguration do?", choices: ["Creates a second DataSource and fails with NoUniqueBeanDefinitionException", "Backs off because of @ConditionalOnMissingBean", "Replaces yours with HikariCP", "Wraps yours in a proxy"], answer: 1, explain: "Auto-configuration runs after user configuration and its DataSource bean is conditional on there being none, so your bean wins." },
      { q: "application.yml sets app.ai.model=a, the environment has APP_AI_MODEL=b and the app starts with --app.ai.model=c. Which value is bound?", choices: ["a", "b", "c", "Startup fails because of the conflict"], answer: 2, explain: "Command-line arguments have higher precedence than environment variables, which beat config files." },
      { q: "Which property is set by the environment variable SPRING_DATASOURCE_HIKARI_MAXIMUMPOOLSIZE?", choices: ["spring.datasource.hikari.maximum.pool.size", "spring.datasource.hikari.maximum-pool-size", "Nothing, environment variables cannot set nested keys", "spring_datasource_hikari"], answer: 1, explain: "Underscores become dots and the dashes of the canonical name are removed, so the canonical spring.datasource.hikari.maximum-pool-size matches." },
      { q: "A library ships its auto-configuration only in META-INF/spring.factories under the EnableAutoConfiguration key. On Spring Boot 3.5 what happens?", choices: ["It works but logs a deprecation warning", "It is ignored", "Startup fails with an error naming the file", "It works only with --debug"], answer: 1, explain: "Boot 3.0 removed that loading path; only AutoConfiguration.imports files are read, so the class is never considered." },
    ],
  },
  /* ------------------------------------------------------------------ 3 */
  {
    id: "rest-mvc", title: "Building REST APIs with Spring Web MVC",
    lead: "Follow one HTTP request from the socket to your controller and back, then build the pieces every real API needs: typed inputs, correct status codes, consistent errors, outbound calls and pagination.",
    diagrams: [{ svg: D.flow([{ t: "Tomcat", s: "thread per request" }, { t: "Filters", s: "security, CORS, logging", c: "vio" }, { t: "DispatcherServlet", c: "alt" }, { t: "HandlerMapping", s: "path + method" }, { t: "@RestController", s: "your method", c: "acc" }, { t: "Service + repository", c: "acc" }, { t: "Message converter", s: "Jackson to JSON", c: "alt" }]), caption: "Every request takes this path. Errors anywhere after the DispatcherServlet are turned into responses by exception resolvers." }],
    sections: [
      {
        t: "The DispatcherServlet and @RestController",
        body: `<p>Spring MVC is built on the Servlet API. Boot registers one servlet, the <b>DispatcherServlet</b>, mapped to <code>/</code>. For each request it finds the matching controller method (the <b>handler</b>), converts the request into the method's arguments, calls it, and converts the return value into the response body. <code>@RestController</code> is <code>@Controller</code> plus <code>@ResponseBody</code>: the return value <i>is</i> the response body, serialised by Jackson, rather than the name of an HTML view.</p>`,
        code: { title: "The smallest useful controller", java: R`
package com.example.docs.web;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
class PingController {

    record Ping(String status, String service) {}

    @GetMapping("/ping")
    Ping ping() {
        return new Ping("ok", "docs-api");
    }
}`, http: R`
$ curl -i http://localhost:8080/api/ping` },
        output: R`
HTTP/1.1 200
Content-Type: application/json

{"status":"ok","service":"docs-api"}`,
        works: `<p>The mapping <code>GET /api/ping</code> was registered at startup. At request time the DispatcherServlet finds it, calls <code>ping()</code>, and because the class is a <code>@RestController</code>, writes the returned record with Jackson. Record components are written in declaration order. (Tomcat omits the reason phrase after the status code, which is why the status line ends in a space.)</p>`,
        steps: [
          "At startup <code>RequestMappingHandlerMapping</code> scans controller beans and builds a registry from (path pattern, HTTP method, consumes, produces) to handler method.",
          "A Tomcat worker thread accepts the request and runs the servlet filter chain (Spring Security, CORS, character encoding, observation).",
          "<code>DispatcherServlet.doDispatch</code> asks each <code>HandlerMapping</code> for a handler; the best match for <code>GET /api/ping</code> wins.",
          "<code>RequestMappingHandlerAdapter</code> resolves each argument with <code>HandlerMethodArgumentResolver</code>s and invokes the method.",
          "Because of <code>@ResponseBody</code>, <code>RequestResponseBodyMethodProcessor</code> picks an <code>HttpMessageConverter</code> that can write the return type in a media type the client accepts: Jackson's JSON converter here.",
        ],
        breaks: {
          t: "@Controller instead of @RestController",
          lang: "java",
          code: R`
@Controller
@RequestMapping("/api")
class PingController {
    @GetMapping("/ping")
    String ping() {
        return "ping";          // meant as the body, treated as a view name
    }
}`,
          error: R`
jakarta.servlet.ServletException: Circular view path [ping]: would dispatch back to the current handler URL [/api/ping] again. Check your ViewResolver setup! (Hint: This may be the result of an unspecified view, due to default view name generation.)
(the client receives a 500)`,
          why: `<p>Without <code>@ResponseBody</code>, step 5 does not happen. A <code>String</code> returned from a plain <code>@Controller</code> is a <b>view name</b>. With no template engine, Boot's fallback <code>InternalResourceViewResolver</code> turns <code>ping</code> into a forward to the URL <code>/api/ping</code>, which is the URL being handled, so Spring stops the loop with this exception.</p>`,
          fix: R`
@RestController            // = @Controller + @ResponseBody on every method
@RequestMapping("/api")
class PingController {
    @GetMapping("/ping")
    String ping() { return "pong"; }
}`,
        },
      },
      {
        t: "Path variables and request parameters",
        body: `<p>Identify a resource with a <b>path variable</b> (<code>/api/documents/42</code>) and filter, sort or page a collection with <b>query parameters</b> (<code>/api/documents/search?q=refund&amp;limit=5</code>). <code>@PathVariable</code> and <code>@RequestParam</code> bind them to method parameters and convert the strings to <code>long</code>, <code>int</code>, enums, <code>UUID</code> or dates. A <code>@RequestParam</code> is required unless you give it a <code>defaultValue</code>, mark it <code>required = false</code>, or use <code>Optional</code>.</p>`,
        code: { title: "Reading the URL", java: R`
@RestController
@RequestMapping("/api/documents")
class DocumentController {
    private final DocumentService service;

    DocumentController(DocumentService service) {
        this.service = service;
    }

    @GetMapping("/{id}")
    DocumentResponse get(@PathVariable long id) {
        return service.get(id);
    }

    @GetMapping("/search")
    List<DocumentResponse> search(@RequestParam String q,
                                  @RequestParam(defaultValue = "10") int limit) {
        return service.search(q, limit);
    }
}`, http: R`
$ curl 'http://localhost:8080/api/documents/search?q=refund&limit=2'` },
        output: R`
[{"id":42,"title":"Refund policy","createdAt":"2026-12-01T09:30:00Z"},
 {"id":57,"title":"Refunds for annual plans","createdAt":"2026-12-09T14:02:11Z"}]`,
        works: `<p>The literal path <code>/search</code> is more specific than <code>/{id}</code>, so it wins for that URL. <code>q</code> and <code>limit</code> are read from the query string, and <code>"2"</code> is converted to the <code>int</code> 2. A request to <code>/api/documents/42</code> matches <code>/{id}</code> and binds 42 to <code>id</code>.</p>`,
        steps: [
          "When several patterns match, the handler mapping sorts them by specificity: fewer variables and wildcards and longer literal parts win.",
          "<code>PathVariableMethodArgumentResolver</code> takes the variable from the matched pattern; <code>RequestParamMethodArgumentResolver</code> reads the query string or form parameters.",
          "Strings are converted to the parameter type through the <code>WebDataBinder</code>'s conversion service.",
          "A required parameter that is absent raises <code>MissingServletRequestParameterException</code>; a value that cannot be converted raises <code>MethodArgumentTypeMismatchException</code>. Both become HTTP 400.",
        ],
        breaks: {
          t: "Calling the search without the required parameter",
          lang: "http",
          code: R`
$ curl -i http://localhost:8080/api/documents/search`,
          error: R`
WARN ... .w.s.m.s.DefaultHandlerExceptionResolver : Resolved [org.springframework.web.bind.MissingServletRequestParameterException: Required request parameter 'q' for method parameter type String is not present]

HTTP/1.1 400
Content-Type: application/json

{"timestamp":"2026-12-15T10:15:30.123+00:00","status":400,"error":"Bad Request","path":"/api/documents/search"}`,
          why: `<p>Step 4: <code>q</code> has no default and is required, so the argument resolver throws before your method runs. Spring's <code>DefaultHandlerExceptionResolver</code> maps it to 400, and Boot's error controller renders its default JSON body. The client gets a 400 but no hint about which parameter was missing, because Boot hides exception messages by default.</p>`,
          fix: R`
@GetMapping("/search")
List<DocumentResponse> search(@RequestParam(required = false) String q,
                              @RequestParam(defaultValue = "10") int limit) {
    return (q == null || q.isBlank()) ? service.recent(limit) : service.search(q, limit);
}
// and enable RFC 9457 bodies that include the reason:  spring.mvc.problemdetails.enabled=true`,
        },
      },
      {
        t: "Request bodies, Jackson, ResponseEntity and content negotiation",
        body: `<p><code>@RequestBody</code> turns the JSON body into a Java object, typically a <b>record</b> used as a request DTO. To control the status code and headers, return <code>ResponseEntity</code>: a creation should answer <b>201 Created</b> with a <code>Location</code> header pointing at the new resource. <b>Content negotiation</b> picks the representation: the request's <code>Content-Type</code> must be one a converter can read (otherwise 415), and the response is written in a type allowed by the <code>Accept</code> header (otherwise 406). Boot configures Jackson to write dates as ISO-8601 strings rather than numbers.</p>`,
        code: { title: "Create a document and return 201", java: R`
record CreateDocumentRequest(String title, String content) {}
record DocumentResponse(long id, String title, Instant createdAt) {}

@PostMapping
ResponseEntity<DocumentResponse> create(@RequestBody CreateDocumentRequest request) {
    DocumentResponse saved = service.create(request);
    URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(saved.id())
            .toUri();
    return ResponseEntity.created(location).body(saved);
}`, http: R`
$ curl -i -X POST http://localhost:8080/api/documents \
    -H 'Content-Type: application/json' \
    -d '{"title":"Refund policy","content":"Refunds are issued within 14 days."}'` },
        output: R`
HTTP/1.1 201
Location: http://localhost:8080/api/documents/43
Content-Type: application/json

{"id":43,"title":"Refund policy","createdAt":"2026-12-15T10:15:30.123456Z"}`,
        works: `<p>The <code>Content-Type</code> header says JSON, so the Jackson converter reads the body into the record through its canonical constructor. <code>ResponseEntity.created(uri)</code> sets status 201 and the <code>Location</code> header, and the body is written as JSON because the client accepts any type and JSON is the first match.</p>`,
        steps: [
          "<code>RequestResponseBodyMethodProcessor</code> resolves the <code>@RequestBody</code> argument: it reads the request's <code>Content-Type</code> and asks each <code>HttpMessageConverter</code> whether it can read that media type into the parameter type.",
          "Jackson's converter parses the JSON; for a record it calls the canonical constructor with the matching properties.",
          "The method returns a <code>ResponseEntity</code>; its status and headers are copied to the response.",
          "For the body, Spring intersects the client's <code>Accept</code> types with the types the converters can produce for <code>DocumentResponse</code>, picks the best, and writes it.",
        ],
        breaks: {
          t: "Posting JSON without a Content-Type header",
          lang: "http",
          code: R`
$ curl -i -X POST http://localhost:8080/api/documents \
    -d '{"title":"Refund policy","content":"..."}'
# curl -d defaults to Content-Type: application/x-www-form-urlencoded`,
          error: R`
WARN ... .w.s.m.s.DefaultHandlerExceptionResolver : Resolved [org.springframework.web.HttpMediaTypeNotSupportedException: Content-Type 'application/x-www-form-urlencoded;charset=UTF-8' is not supported]

HTTP/1.1 415 `,
          why: `<p>Step 1 finds no converter that reads <code>application/x-www-form-urlencoded</code> into a <code>CreateDocumentRequest</code>. Jackson only claims <code>application/json</code> and <code>application/*+json</code>. Spring answers 415 Unsupported Media Type before your method runs. (The charset was added by the character-encoding filter Boot registers.)</p>`,
          fix: R`
$ curl -i -X POST http://localhost:8080/api/documents \
    -H 'Content-Type: application/json' \
    -d '{"title":"Refund policy","content":"Refunds are issued within 14 days."}'`,
        },
        tip: "Malformed JSON is a different failure: <code>HttpMessageNotReadableException</code> (\"JSON parse error ...\"), also a 400. Unknown JSON properties are ignored by default in Boot, which keeps old clients working when you add fields.",
      },
      {
        t: "Consistent errors with @RestControllerAdvice and ProblemDetail",
        body: `<p>Throw domain exceptions from services (<code>DocumentNotFoundException</code>) and translate them to HTTP in one place: a <code>@RestControllerAdvice</code> class with <code>@ExceptionHandler</code> methods. Return a <code>ProblemDetail</code>, Spring's implementation of the standard <b>problem details</b> format (RFC 9457): a JSON object with <code>type</code>, <code>title</code>, <code>status</code>, <code>detail</code>, <code>instance</code> and any extra properties, served as <code>application/problem+json</code>. Setting <code>spring.mvc.problemdetails.enabled=true</code> makes Spring's own exceptions (400, 404, 405, 415 and friends) use the same format.</p>`,
        code: { title: "One advice for the whole API", java: R`
public class DocumentNotFoundException extends RuntimeException {
    private final long id;

    public DocumentNotFoundException(long id) {
        super("Document " + id + " not found");
        this.id = id;
    }

    public long id() { return id; }
}

@RestControllerAdvice
class ApiExceptionHandler {

    @ExceptionHandler(DocumentNotFoundException.class)
    ProblemDetail notFound(DocumentNotFoundException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Document not found");
        problem.setType(URI.create("https://docs.example.com/errors/document-not-found"));
        problem.setProperty("documentId", ex.id());
        return problem;
    }
}`, props: R`
spring.mvc.problemdetails.enabled=true`, http: R`
$ curl -i http://localhost:8080/api/documents/42` },
        output: R`
HTTP/1.1 404
Content-Type: application/problem+json

{"type":"https://docs.example.com/errors/document-not-found","title":"Document not found","status":404,"detail":"Document 42 not found","instance":"/api/documents/42","documentId":42}`,
        works: `<p>The exception escapes the controller, and the DispatcherServlet asks its exception resolvers for help. The advice's handler matches the exception type and returns a <code>ProblemDetail</code>; Spring uses its <code>status</code> for the HTTP status, fills <code>instance</code> with the request path because it was not set, and writes it as <code>application/problem+json</code>. Extra properties appear at the top level of the JSON.</p>`,
        steps: [
          "The service throws <code>DocumentNotFoundException</code>; it propagates out of the controller method.",
          "<code>DispatcherServlet.processHandlerException</code> asks each <code>HandlerExceptionResolver</code> in turn; the first is <code>ExceptionHandlerExceptionResolver</code>, which looks for a matching <code>@ExceptionHandler</code> in the controller and then in <code>@ControllerAdvice</code> beans.",
          "The closest match by exception type hierarchy is invoked; its return value is handled like a normal controller return value.",
          "A returned <code>ProblemDetail</code> sets the response status and is written by Jackson with the problem+json media type.",
          "If no resolver handles the exception, it reaches the servlet container, which forwards to Boot's <code>/error</code> endpoint and logs the stack trace.",
        ],
        breaks: {
          t: "No handler: every domain error becomes a 500",
          lang: "java",
          code: R`
// No @RestControllerAdvice for DocumentNotFoundException
public DocumentResponse get(long id) {
    return repository.findById(id).map(mapper::toResponse)
            .orElseThrow(() -> new DocumentNotFoundException(id));
}`,
          error: R`
ERROR ... o.a.c.c.C.[.[.[/].[dispatcherServlet] : Servlet.service() for servlet [dispatcherServlet] in context with path [] threw exception [Request processing failed: com.example.docs.DocumentNotFoundException: Document 42 not found] with root cause

HTTP/1.1 500
{"timestamp":"2026-12-15T10:15:30.123+00:00","status":500,"error":"Internal Server Error","path":"/api/documents/42"}`,
          why: `<p>Step 5: no resolver knows this exception, so it falls through to the container. The client sees a server error for what is really "not found", monitoring counts it as a 5xx incident, and the log fills with stack traces for normal traffic.</p>`,
          fix: R`
// Either the advice above, or for simple cases annotate the exception:
@ResponseStatus(HttpStatus.NOT_FOUND)
public class DocumentNotFoundException extends RuntimeException { ... }`,
        },
        fact: "RFC 7807, the first \"Problem Details for HTTP APIs\" standard, was published in 2016. In July 2023 it was replaced by RFC 9457, which keeps the same format and adds guidance such as a registry of common problem types.",
      },
      {
        t: "Calling other services with RestClient",
        body: `<p>Your API will call others: an embedding service, a model gateway, a billing API. <code>RestClient</code> (Spring Framework 6.1, Boot 3.2) is the modern synchronous HTTP client with a fluent API; it replaces most uses of <code>RestTemplate</code>. Inject the auto-configured <code>RestClient.Builder</code> rather than calling <code>RestClient.create()</code>: Boot's builder carries the application's Jackson settings and the observation registry, so outgoing calls are measured and traced. By default <code>retrieve()</code> throws an exception for any 4xx or 5xx response.</p>`,
        code: { title: "A typed client for an embedding service", java: R`
package com.example.docs.embed;

import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
class EmbeddingClient {
    record EmbedRequest(List<String> texts) {}
    record EmbedResponse(List<float[]> vectors) {}

    private final RestClient restClient;

    EmbeddingClient(RestClient.Builder builder) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(2_000);     // milliseconds
        factory.setReadTimeout(30_000);
        this.restClient = builder
                .baseUrl("http://embedder:8000")
                .requestFactory(factory)
                .build();
    }

    List<float[]> embed(List<String> texts) {
        return restClient.post()
                .uri("/v1/embed")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new EmbedRequest(texts))
                .retrieve()
                .body(EmbedResponse.class)
                .vectors();
    }
}` },
        works: `<p>The builder adds the base URL, timeouts and Boot's message converters. <code>body(new EmbedRequest(...))</code> is serialised to JSON, and <code>retrieve().body(EmbedResponse.class)</code> deserialises a 2xx response. Timeouts make a slow dependency fail fast instead of holding a request thread forever.</p>`,
        steps: [
          "<code>RestClientAutoConfiguration</code> provides a prototype-scoped <code>RestClient.Builder</code> customised with the application's message converters and observation support.",
          "Each call builds a request: method, URI (expanding templates such as <code>/v1/models/{name}</code>), headers and body.",
          "The request factory opens the connection with the configured timeouts and the body is written by an <code>HttpMessageConverter</code>.",
          "<code>retrieve()</code> applies status handlers: the default handler throws <code>HttpClientErrorException</code> for 4xx and <code>HttpServerErrorException</code> for 5xx, with subclasses such as <code>HttpClientErrorException.NotFound</code>.",
          "For a 2xx response, <code>body(Type)</code> picks a converter for the response <code>Content-Type</code> and returns the object.",
        ],
        breaks: {
          t: "Expecting null when the other service answers 404",
          lang: "java",
          code: R`
ModelInfo info = restClient.get()
        .uri("/v1/models/{name}", name)
        .retrieve()
        .body(ModelInfo.class);
if (info == null) {                 // never reached on a 404
    return ModelInfo.unknown(name);
}`,
          error: R`
org.springframework.web.client.HttpClientErrorException$NotFound: 404 Not Found: "{"detail":"model not found"}"`,
          why: `<p>Step 4: <code>retrieve()</code> treats every 4xx as an error and throws before <code>body</code> could return anything. The exception escapes your method and, without a handler, becomes a 500 in your own API.</p>`,
          fix: R`
try {
    return restClient.get()
            .uri("/v1/models/{name}", name)
            .retrieve()
            .body(ModelInfo.class);
} catch (HttpClientErrorException.NotFound e) {
    return ModelInfo.unknown(name);
}
// Alternatively register .onStatus(...) to translate specific statuses into your own exceptions.`,
        },
        warn: "Always pass path segments as URI template variables (<code>.uri(\"/v1/models/{name}\", name)</code>), never by string concatenation. Variables are encoded correctly, and metrics group all calls under one URI tag instead of one tag per value.",
      },
      {
        t: "Pagination and sorting",
        body: `<p>Never return an unbounded list. Spring Data's web support lets a controller accept a <code>Pageable</code> built from the query string (<code>?page=0&amp;size=20&amp;sort=createdAt,desc</code>) and pass it straight to a repository, which returns a <code>Page</code> with the content and totals. Return a stable JSON shape: Spring Data 3.3+ provides <code>PagedModel</code>, which writes the content and a small <code>page</code> metadata object. The requested size is capped by <code>spring.data.web.pageable.max-page-size</code> (2000 by default; lower it).</p>`,
        code: { title: "A paginated list endpoint", java: R`
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.web.PagedModel;

@GetMapping
PagedModel<DocumentResponse> list(
        @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
    return new PagedModel<>(repository.findAll(pageable).map(mapper::toResponse));
}`, props: R`
spring.data.web.pageable.max-page-size=100`, http: R`
$ curl 'http://localhost:8080/api/documents?page=1&size=2&sort=createdAt,desc'` },
        output: R`
{"content":[{"id":57,"title":"Refunds for annual plans","createdAt":"2026-12-09T14:02:11Z"},
            {"id":42,"title":"Refund policy","createdAt":"2026-12-01T09:30:00Z"}],
 "page":{"size":2,"number":1,"totalElements":134,"totalPages":67}}`,
        works: `<p><code>PageableHandlerMethodArgumentResolver</code> builds the <code>Pageable</code> from the query string, falling back to the defaults on the annotation. The repository issues a limited, ordered query plus a count query, and <code>PagedModel</code> writes a JSON structure that does not depend on Spring's internal <code>PageImpl</code> class.</p>`,
        steps: [
          "Spring Data's web support (auto-configured by Boot) registers a resolver for <code>Pageable</code> and <code>Sort</code> parameters.",
          "It reads <code>page</code> (zero-based), <code>size</code> (capped at the max page size) and each <code>sort=property,direction</code> parameter.",
          "The repository translates the <code>Pageable</code> into SQL <code>ORDER BY</code>, an offset and a row limit, and runs a second <code>count</code> query for the totals.",
          "<code>Page.map</code> converts entities to DTOs while keeping the paging metadata, and <code>PagedModel</code> exposes only <code>content</code> and <code>page</code>.",
        ],
        breaks: {
          t: "Returning the Page object directly",
          lang: "java",
          code: R`
@GetMapping
Page<DocumentResponse> list(Pageable pageable) {
    return repository.findAll(pageable).map(mapper::toResponse);
}`,
          error: R`
WARN ... : Serializing PageImpl instances as-is is not supported, meaning that there is no guarantee about the stability of the resulting JSON structure!
	For a stable JSON structure, please use Spring Data's PagedModel (globally via @EnableSpringDataWebSupport(pageSerializationMode = VIA_DTO))
	...`,
          why: `<p>Jackson serialises <code>PageImpl</code> by reflection, so the JSON contains whatever getters that class happens to have (<code>pageable</code>, <code>sort</code>, <code>first</code>, <code>numberOfElements</code> and more). Those are implementation details that can change between Spring Data versions and silently break clients, so Spring Data warns once at runtime.</p>`,
          fix: R`
@GetMapping
PagedModel<DocumentResponse> list(Pageable pageable) {
    return new PagedModel<>(repository.findAll(pageable).map(mapper::toResponse));
}
// or globally: @EnableSpringDataWebSupport(pageSerializationMode = EnableSpringDataWebSupport.PageSerializationMode.VIA_DTO)`,
        },
        tip: "Offset paging gets slower as the offset grows and can skip or repeat rows when data changes. For feeds and infinite scroll, use keyset (cursor) pagination: <code>where created_at &lt; :lastSeen order by created_at desc limit 20</code>, or Spring Data's <code>ScrollPosition</code> API.",
      },
    ],
    scenario: `<p>A retail company exposes a product-search API to its mobile app and to an internal RAG assistant. The assistant's tool-calling layer depends on predictable errors, so the team returns RFC 9457 problem details for every failure (404 for unknown SKUs, 400 with field errors for bad filters, 503 when the inventory service is down), pages every list with a capped size, and calls the inventory service through a <code>RestClient</code> with two-second connect and five-second read timeouts. When the inventory service slows down, requests now fail fast with a 503 problem instead of piling up and exhausting Tomcat's thread pool.</p>`,
    pitfalls: [
      "Using <code>@Controller</code> without <code>@ResponseBody</code> and getting view resolution errors instead of JSON.",
      "Letting domain exceptions escape as 500s instead of mapping them to 404, 409 or 422 in an advice.",
      "Returning JPA entities instead of DTOs, leaking internal fields and triggering lazy loading during serialisation.",
      "Calling other services without timeouts, so a slow dependency exhausts your request threads.",
      "Building outbound URLs by string concatenation: broken encoding and one metrics tag per URL.",
      "Returning unbounded lists or raw <code>Page</code> objects.",
    ],
    why: [
      ["Why is 201 with a Location header the right response to a POST that creates something?", "It tells the client the resource was created and exactly where to fetch it, without inventing a custom field."],
      ["Why centralise error handling in @RestControllerAdvice?", "Every endpoint returns the same error shape, controllers stay focused on the happy path, and the mapping from exception to status code lives in one reviewed place."],
      ["Why inject RestClient.Builder instead of calling RestClient.create()?", "The auto-configured builder carries Boot's Jackson configuration and observation support, so outgoing calls are serialised consistently and appear in metrics and traces."],
    ],
    recall: [
      ["What is the difference between @Controller and @RestController?", "@RestController adds @ResponseBody, so return values are written as the response body instead of being treated as view names."],
      ["Which component turns a Java object into JSON?", "An HttpMessageConverter, the Jackson-based one for JSON."],
      ["Which status does a missing required @RequestParam produce?", "400 Bad Request (MissingServletRequestParameterException)."],
      ["What media type does a ProblemDetail response use?", "application/problem+json."],
      ["What does RestClient's retrieve() do on a 404 by default?", "Throws HttpClientErrorException.NotFound."],
      ["What query parameters does a Pageable read?", "page (zero-based), size and sort=property,direction."],
    ],
    quiz: [
      { q: "A POST with a JSON body is sent with Content-Type: text/plain to a method taking @RequestBody CreateDocumentRequest. What does the client get?", choices: ["200 with an empty object", "400 Bad Request", "415 Unsupported Media Type", "406 Not Acceptable"], answer: 2, explain: "No message converter can read text/plain into the record type, so Spring raises HttpMediaTypeNotSupportedException, which maps to 415." },
      { q: "Both @GetMapping(\"/{id}\") and @GetMapping(\"/search\") are on the same controller. Which handles GET /api/documents/search?", choices: ["/{id}, then fails to convert \"search\" to long", "/search, because literal paths are more specific", "Whichever method is declared first", "Neither: Spring reports an ambiguous mapping"], answer: 1, explain: "Spring sorts matching patterns by specificity and a pattern without variables wins over one with a variable." },
      { q: "Which return type gives a stable JSON structure for a page of results in Spring Data 3.3+?", choices: ["Page<T>", "PageImpl<T>", "PagedModel<T>", "List<T> with an X-Total header only"], answer: 2, explain: "PagedModel writes content plus a small page metadata object. Serialising PageImpl directly is unsupported and logs a warning." },
      { q: "An @ExceptionHandler returns a ProblemDetail created with HttpStatus.CONFLICT. What status does the client receive?", choices: ["200, because the handler returned normally", "409", "500", "It depends on @ResponseStatus on the class"], answer: 1, explain: "Spring uses the ProblemDetail's status as the HTTP status when it is returned from a handler." },
    ],
  },
  /* ------------------------------------------------------------------ 4 */
  {
    id: "validation", title: "Validation with Jakarta Bean Validation",
    lead: "Reject bad input at the edge, with constraints declared once on your types and a clean 400 response that tells the client exactly what to fix.",
    body: `<p><b>Jakarta Bean Validation</b> is a specification: you annotate fields, record components and method parameters with <b>constraints</b> (<code>@NotBlank</code>, <code>@Size</code>, <code>@Email</code>) and a <b>validator</b> checks objects against them. <b>Hibernate Validator</b> is the implementation that <code>spring-boot-starter-validation</code> brings in. Spring integrates it in three places: request bodies and parameters in controllers, method calls on beans annotated <code>@Validated</code>, and <code>@ConfigurationProperties</code> at startup.</p>`,
    sections: [
      {
        t: "Validating request bodies with @Valid",
        body: `<p>Put constraints on the request record and <code>@Valid</code> on the <code>@RequestBody</code> parameter. If any constraint fails, your method is never called: Spring throws <code>MethodArgumentNotValidException</code>, which becomes a 400. Validation lives in the DTO, so every endpoint that accepts it gets the same rules.</p>`,
        code: { title: "Constraints on a request record", java: R`
package com.example.users;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateUserRequest(
        @NotBlank @Size(max = 80) String name,
        @NotBlank @Email String email,
        @Min(13) @Max(120) int age) {
}

@RestController
@RequestMapping("/api/users")
class UserController {
    @PostMapping
    ResponseEntity<UserResponse> create(@Valid @RequestBody CreateUserRequest request) {
        ...
    }
}`, props: R`
spring.mvc.problemdetails.enabled=true`, http: R`
$ curl -i -X POST http://localhost:8080/api/users -H 'Content-Type: application/json' \
    -d '{"name":"","email":"not-an-email","age":9}'` },
        output: R`
HTTP/1.1 400
Content-Type: application/problem+json

{"type":"about:blank","title":"Bad Request","status":400,"detail":"Invalid request content.","instance":"/api/users"}`,
        works: `<p>After Jackson builds the record, Spring sees <code>@Valid</code> and runs the validator. Three constraints fail, so the controller method is skipped and a 400 problem is returned. (The next concepts show how to include the field errors in the body.)</p>`,
        steps: [
          "<code>RequestResponseBodyMethodProcessor</code> reads the body into <code>CreateUserRequest</code>.",
          "It checks the parameter for <code>@Valid</code> or <code>@Validated</code>; if present, it validates the object with the auto-configured <code>LocalValidatorFactoryBean</code>, which delegates to Hibernate Validator.",
          "Hibernate Validator reads the constraint metadata of the class (cached after the first time) and evaluates each constraint's validator on each property.",
          "Violations are collected into a <code>BindingResult</code>. If there are errors and the method has no <code>BindingResult</code> parameter, <code>MethodArgumentNotValidException</code> is thrown.",
          "The exception maps to 400; with problem details enabled, Boot's <code>ProblemDetailsExceptionHandler</code> writes the problem+json body.",
        ],
        breaks: {
          t: "Forgetting @Valid",
          lang: "java",
          code: R`
@PostMapping
ResponseEntity<UserResponse> create(@RequestBody CreateUserRequest request) {   // no @Valid
    ...
}`,
          error: R`
HTTP/1.1 201
{"id":981,"name":"","email":"not-an-email","age":9}      <- invalid data stored`,
          why: `<p>Step 2 only validates when the parameter carries <code>@Valid</code> or <code>@Validated</code>. The annotations on the record are metadata; nothing reads them unless something asks the validator to. The invalid user goes straight to the database.</p>`,
          fix: R`
@PostMapping
ResponseEntity<UserResponse> create(@Valid @RequestBody CreateUserRequest request) { ... }`,
        },
        warn: "Without <code>spring-boot-starter-validation</code> on the classpath the <code>jakarta.validation</code> annotations do not even compile. The web starter does not include validation since Boot 2.3.",
      },
      {
        t: "The common constraints and how null is treated",
        body: `<p>The constraints you will use daily: <code>@NotNull</code> (not null), <code>@NotEmpty</code> (not null and not empty, for strings and collections), <code>@NotBlank</code> (not null and has at least one non-whitespace character), <code>@Size(min, max)</code>, <code>@Min</code>/<code>@Max</code>, <code>@Positive</code>/<code>@PositiveOrZero</code>, <code>@Email</code>, <code>@Pattern(regexp)</code>, <code>@Past</code>/<code>@Future</code>, <code>@Digits</code>. The rule that surprises everyone: <b>almost every constraint considers null valid</b>. Only the "not" constraints reject null, so a required field needs one of them in addition to its format constraint.</p>`,
        code: { title: "Running the validator directly", java: R`
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

record Signup(@NotBlank @Size(max = 80) String name,
              @NotBlank @Email String email,
              @Min(13) int age) {}

Validator validator = Validation.buildDefaultValidatorFactory().getValidator();
validator.validate(new Signup("", "not-an-email", 9)).stream()
        .map(v -> v.getPropertyPath() + ": " + v.getMessage())
        .sorted()
        .forEach(System.out::println);` },
        output: R`
age: must be greater than or equal to 13
email: must be a well-formed email address
name: must not be blank`,
        works: `<p>Each failing constraint produces one <code>ConstraintViolation</code> with the property path and a message interpolated from the constraint's default template. The result is a <code>Set</code>, so the order is not guaranteed; the example sorts it.</p>`,
        steps: [
          "<code>validate</code> looks up the bean metadata: every constraint annotation on the class, its fields, getters and record components.",
          "For each constraint it picks the <code>ConstraintValidator</code> registered for that annotation and the property's type (for example the <code>@Size</code> validator for <code>CharSequence</code>).",
          "The validator's <code>isValid</code> is called with the property value. Built-in validators other than the null-checks return true for null.",
          "Failures are turned into violations with messages from the default English bundle, or from <code>ValidationMessages.properties</code> if you provide one.",
        ],
        breaks: {
          t: "A format constraint alone does not make a field required",
          lang: "java",
          code: R`
record CreateDocumentRequest(@Size(min = 1, max = 200) String title) {}

validator.validate(new CreateDocumentRequest(null));    // client sent {}`,
          error: R`
[]      <- no violations, title is null`,
          why: `<p>Step 3: the <code>@Size</code> validator returns true for null by design, so that optional fields can carry format rules. A missing <code>title</code> passes validation and fails later, maybe as a database constraint error, maybe as a NullPointerException.</p>`,
          fix: R`
record CreateDocumentRequest(@NotBlank @Size(max = 200) String title) {}`,
        },
      },
      {
        t: "Nested objects and collections",
        body: `<p>Validation does not cascade automatically. To validate an object inside another object, put <code>@Valid</code> on the field (or record component). To validate each element of a list, put the constraint or <code>@Valid</code> on the <b>type argument</b>: <code>List&lt;@Valid OrderLine&gt;</code>, <code>List&lt;@NotBlank String&gt;</code>. The violation paths then point into the structure, such as <code>lines[1].quantity</code>.</p>`,
        code: { title: "An order with an address and line items", java: R`
public record CreateOrderRequest(
        @NotNull @Valid Address shippingAddress,
        @NotEmpty @Size(max = 50) List<@Valid OrderLine> lines) {
}

public record Address(@NotBlank String city,
                      @Pattern(regexp = "\\d{5}") String zip) {}

public record OrderLine(@NotBlank String sku,
                        @Positive int quantity) {}

// validating:
new CreateOrderRequest(
        new Address("Berlin", "1011"),
        List.of(new OrderLine("SKU-1", 2), new OrderLine("SKU-2", 0)))` },
        output: R`
lines[1].quantity: must be greater than 0
shippingAddress.zip: must match "\d{5}"`,
        works: `<p><code>@Valid</code> on <code>shippingAddress</code> tells the validator to descend into the <code>Address</code> and check its constraints. <code>@Valid</code> on the list's type argument makes it descend into every element. Each violation's path records how it got there.</p>`,
        steps: [
          "The validator checks constraints declared directly on <code>CreateOrderRequest</code>'s components: <code>@NotNull</code> and <code>@NotEmpty</code>, <code>@Size</code>.",
          "For a component marked <code>@Valid</code>, it validates the referenced object recursively, prefixing the paths with the component name.",
          "For a container such as <code>List</code>, type-argument constraints are applied to every element, with an index in the path.",
          "Cycles are detected, so an object graph that refers back to itself does not loop.",
        ],
        breaks: {
          t: "Missing @Valid on the nested type",
          lang: "java",
          code: R`
public record CreateOrderRequest(
        @NotNull Address shippingAddress,        // no @Valid
        @NotEmpty List<OrderLine> lines) {}      // no @Valid on the element type`,
          error: R`
[]      <- zip "1011" and quantity 0 are accepted`,
          why: `<p>Steps 2 and 3 only happen when asked. Without <code>@Valid</code>, the validator checks that the address is not null and that the list is not empty, and stops there. The constraints inside <code>Address</code> and <code>OrderLine</code> are never read.</p>`,
          fix: R`
public record CreateOrderRequest(
        @NotNull @Valid Address shippingAddress,
        @NotEmpty List<@Valid OrderLine> lines) {}`,
        },
      },
      {
        t: "Custom constraints",
        body: `<p>When a rule is specific to your domain (a supported model name, a valid SKU, an end date after a start date), write a <b>custom constraint</b>: an annotation meta-annotated with <code>@Constraint</code>, plus a <code>ConstraintValidator</code>. In Spring, validators are created through the bean factory, so they can use constructor injection to reach other beans.</p>`,
        code: { title: "Only accept models the platform supports", java: R`
package com.example.ai.validation;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Documented
@Constraint(validatedBy = SupportedModelValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface SupportedModel {
    String message() default "must be one of the supported models";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}

class SupportedModelValidator implements ConstraintValidator<SupportedModel, String> {
    private final ModelCatalog catalog;

    SupportedModelValidator(ModelCatalog catalog) {   // injected by Spring
        this.catalog = catalog;
    }

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        return value == null || catalog.supports(value);   // leave null to @NotBlank
    }
}

// usage
public record ChatRequest(@NotBlank @SupportedModel String model,
                          @NotBlank @Size(max = 8000) String prompt) {}` },
        output: R`
model: must be one of the supported models`,
        works: `<p>Hibernate Validator finds <code>@SupportedModel</code> on the component, sees through <code>@Constraint</code> which validator class handles it, asks Spring to create that validator (injecting <code>ModelCatalog</code>), and calls <code>isValid</code>.</p>`,
        steps: [
          "At metadata build time, Hibernate Validator checks that the annotation is a valid constraint definition: it must have <code>message</code>, <code>groups</code> and <code>payload</code> attributes.",
          "When the constraint is first evaluated, the validator class is instantiated through the <code>ConstraintValidatorFactory</code>; Spring's <code>SpringConstraintValidatorFactory</code> creates it as a bean, so constructor injection works.",
          "<code>initialize</code> is called with the annotation instance (useful for annotation attributes), then <code>isValid</code> for each value.",
          "Returning false creates a violation with the annotation's <code>message</code>.",
        ],
        breaks: {
          t: "Leaving out groups and payload",
          lang: "java",
          code: R`
@Constraint(validatedBy = SupportedModelValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface SupportedModel {
    String message() default "must be one of the supported models";
}`,
          error: R`
jakarta.validation.ConstraintDefinitionException: HV000074: com.example.ai.validation.SupportedModel contains Constraint annotation, but does not contain a groups parameter.`,
          why: `<p>Step 1: the specification requires every constraint annotation to declare <code>message</code>, <code>groups</code> and <code>payload</code>. Hibernate Validator checks this when it first builds metadata for a class that uses the annotation, and refuses to continue.</p>`,
          fix: R`
public @interface SupportedModel {
    String message() default "must be one of the supported models";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}`,
        },
        fact: "The <code>javax.validation</code> package became <code>jakarta.validation</code> because Java EE was transferred from Oracle to the Eclipse Foundation, which could not use the <code>javax</code> namespace. Jakarta EE 9 (2020) renamed every package, and Spring Boot 3 requires the Jakarta names.",
      },
      {
        t: "Method validation on services and controller parameters",
        body: `<p>Constraints can also go on method parameters and return values. In controllers (Spring Framework 6.1+), constraints placed directly on <code>@RequestParam</code>, <code>@PathVariable</code> and similar parameters are validated by Spring MVC itself and produce a 400 (<code>HandlerMethodValidationException</code>). For any other bean, such as a service, annotate the class with <code>@Validated</code>; Boot's <code>MethodValidationPostProcessor</code> then wraps it in a proxy that validates arguments on every call and throws <code>ConstraintViolationException</code>.</p>`,
        code: { title: "Guarding a search service", java: R`
@Service
@Validated
public class SearchService {

    public List<Hit> search(@NotBlank String query,
                            @Min(1) @Max(50) int limit) {
        ...
    }
}

// a caller passes bad arguments:
searchService.search("", 500);` },
        output: R`
jakarta.validation.ConstraintViolationException: search.query: must not be blank, search.limit: must be less than or equal to 50`,
        works: `<p>Because the class is <code>@Validated</code>, the bean injected into callers is a proxy. Before delegating, the proxy validates the arguments against the parameter constraints and throws, so the method body never sees invalid input. The paths name the method and parameter (parameter names are available because the Boot parent compiles with <code>-parameters</code>).</p>`,
        steps: [
          "<code>ValidationAutoConfiguration</code> registers a <code>MethodValidationPostProcessor</code>.",
          "In <code>postProcessAfterInitialization</code>, it proxies every bean whose class is annotated <code>@Validated</code>.",
          "On each call, the proxy's <code>MethodValidationInterceptor</code> calls <code>validateParameters</code>, invokes the method, then <code>validateReturnValue</code>.",
          "Violations raise <code>ConstraintViolationException</code>. Like any proxy-based feature, calls on <code>this</code> inside the class are not validated.",
        ],
        breaks: {
          t: "Parameter constraints without @Validated on the class",
          lang: "java",
          code: R`
@Service                      // no @Validated
public class SearchService {
    public List<Hit> search(@NotBlank String query, @Min(1) @Max(50) int limit) { ... }
}

searchService.search("", 500);`,
          error: R`
(no exception: the method runs with an empty query and limit 500, scanning far more rows than intended)`,
          why: `<p>Step 2 only proxies classes annotated <code>@Validated</code>. Without it, the bean is not wrapped, the interceptor never runs, and the parameter annotations are inert metadata.</p>`,
          fix: R`
@Service
@Validated
public class SearchService { ... }
// Map ConstraintViolationException to a 400 problem in your @RestControllerAdvice
// if these services are called with user input; otherwise it surfaces as a 500.`,
        },
      },
      {
        t: "Clean 400 responses with field errors",
        body: `<p>The default 400 says "Invalid request content." but not which fields are wrong. Clients and especially LLM tool callers need the details. Extend <code>ResponseEntityExceptionHandler</code> in your advice and override <code>handleMethodArgumentNotValid</code>: start from the exception's own <code>ProblemDetail</code> and add an <code>errors</code> property. Defining your own <code>ResponseEntityExceptionHandler</code> bean makes Boot's built-in problem details handler back off, so you own the whole format.</p>`,
        code: { title: "Field errors in the problem details", java: R`
package com.example.web;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
class ApiProblemHandler extends ResponseEntityExceptionHandler {

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        ProblemDetail problem = ex.getBody();
        problem.setTitle("Validation failed");
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(fe -> errors.putIfAbsent(fe.getField(), fe.getDefaultMessage()));
        problem.setProperty("errors", errors);
        return handleExceptionInternal(ex, problem, headers, status, request);
    }
}` },
        output: R`
HTTP/1.1 400
Content-Type: application/problem+json

{"type":"about:blank","title":"Validation failed","status":400,"detail":"Invalid request content.",
 "instance":"/api/users",
 "errors":{"name":"must not be blank","email":"must be a well-formed email address","age":"must be greater than or equal to 13"}}`,
        works: `<p><code>MethodArgumentNotValidException</code> already carries a <code>ProblemDetail</code> body and the <code>BindingResult</code>. The override enriches the body and hands it back to the base class, which writes it with the right status and content type. The order of fields in <code>errors</code> follows the binding result and is not guaranteed.</p>`,
        steps: [
          "<code>ResponseEntityExceptionHandler</code> has one <code>@ExceptionHandler</code> method that lists the standard Spring MVC exceptions and dispatches to a protected method per exception.",
          "Your override of <code>handleMethodArgumentNotValid</code> is called for validation failures of <code>@Valid @RequestBody</code> arguments.",
          "<code>handleExceptionInternal</code> builds the <code>ResponseEntity</code>, using the problem's status and setting the <code>application/problem+json</code> type.",
          "Because your class is a <code>ResponseEntityExceptionHandler</code> bean, Boot's <code>ProblemDetailsExceptionHandler</code> (conditional on there being none) is not registered.",
        ],
        breaks: {
          t: "Adding your own @ExceptionHandler for the same exception",
          lang: "java",
          code: R`
@RestControllerAdvice
class ApiProblemHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)     // the base class already handles it
    ProblemDetail invalid(MethodArgumentNotValidException ex) { ... }
}`,
          error: R`
java.lang.IllegalStateException: Ambiguous @ExceptionHandler method mapped for class [org.springframework.web.bind.MethodArgumentNotValidException]: {...}`,
          why: `<p>Step 1: the inherited <code>handleException</code> method is already annotated with <code>@ExceptionHandler</code> for <code>MethodArgumentNotValidException</code>. Two methods in the same advice claim the same exception type, and Spring refuses to pick one when it builds the advice's resolver at startup.</p>`,
          fix: R`
// Override the protected hook instead of declaring a second handler:
@Override
protected ResponseEntity<Object> handleMethodArgumentNotValid(
        MethodArgumentNotValidException ex, HttpHeaders headers,
        HttpStatusCode status, WebRequest request) { ... }`,
        },
        tip: "Add handlers for <code>ConstraintViolationException</code> (service method validation) and <code>HandlerMethodValidationException</code> (controller parameter validation) in the same class, so every validation failure has one shape.",
      },
    ],
    scenario: `<p>An insurance company lets brokers submit claims through an API that an LLM agent also calls on their behalf. When the agent sent an empty policy number, the old service stored a broken claim because the request DTO had <code>@Pattern</code> but no <code>@NotBlank</code>. The team adds the missing "not" constraints, cascades validation into the nested vehicle and driver objects with <code>@Valid</code>, writes a custom <code>@ValidPolicyNumber</code> that checks a checksum, and returns an <code>errors</code> map in the 400 problem. The agent now reads the field errors and corrects its own call on the next attempt.</p>`,
    pitfalls: [
      "Forgetting <code>@Valid</code> on the <code>@RequestBody</code> parameter.",
      "Using a format constraint (<code>@Size</code>, <code>@Email</code>, <code>@Pattern</code>) without <code>@NotNull</code>/<code>@NotBlank</code> for required fields.",
      "Not cascading with <code>@Valid</code> into nested objects and list elements.",
      "Parameter constraints on a service without <code>@Validated</code> on the class, or called through <code>this</code>.",
      "Returning a 400 with no field details, so clients cannot fix their request.",
      "Declaring an <code>@ExceptionHandler</code> for an exception that <code>ResponseEntityExceptionHandler</code> already handles.",
    ],
    why: [
      ["Why do most constraints accept null?", "So that each constraint has a single job: optional fields can have format rules, and requiredness is expressed separately with @NotNull, @NotEmpty or @NotBlank."],
      ["Why validate at the controller rather than only in the database?", "The client gets a precise 400 before any work is done, and the rules are documented in the DTO; database constraints remain a last line of defence."],
      ["Why can custom validators use constructor injection in Spring?", "Spring's ConstraintValidatorFactory creates validator instances through the bean factory, which autowires them."],
    ],
    recall: [
      ["Which starter brings Hibernate Validator?", "spring-boot-starter-validation."],
      ["@NotNull vs @NotEmpty vs @NotBlank?", "Not null; not null and length or size above zero; not null and at least one non-whitespace character."],
      ["How do you validate each element of a list?", "Put the constraint or @Valid on the type argument, for example List<@Valid OrderLine>."],
      ["Which three attributes must every constraint annotation declare?", "message, groups and payload."],
      ["What does @Validated on a service class enable?", "Method validation of parameters and return values through a proxy, throwing ConstraintViolationException."],
      ["Which exception does a failed @Valid @RequestBody raise?", "MethodArgumentNotValidException."],
    ],
    quiz: [
      { q: "A record has @Email String email and the client omits the field. What does validation report?", choices: ["must be a well-formed email address", "must not be null", "No violation", "A NullPointerException"], answer: 2, explain: "@Email treats null as valid. Add @NotBlank to make the field required." },
      { q: "Which declaration validates the constraints inside every OrderLine of the list?", choices: ["@NotEmpty List<OrderLine> lines", "@Valid @NotEmpty List<OrderLine> lines and @Valid on the class OrderLine", "@NotEmpty List<@Valid OrderLine> lines", "@Validated List<OrderLine> lines"], answer: 2, explain: "Cascading is requested with @Valid; on the type argument it applies to every element." },
      { q: "A @Service method has @Min(1) int limit but the class has no @Validated. What happens when it is called with 0?", choices: ["ConstraintViolationException", "MethodArgumentNotValidException", "The call proceeds with 0", "Startup fails"], answer: 2, explain: "Method validation is applied by a proxy that is only created for @Validated classes." },
      { q: "You extend ResponseEntityExceptionHandler. How do you customise the response for @Valid body failures?", choices: ["Add @ExceptionHandler(MethodArgumentNotValidException.class)", "Override handleMethodArgumentNotValid", "Set server.error.include-binding-errors=always only", "Catch the exception in each controller"], answer: 1, explain: "The base class already maps that exception; overriding the protected hook avoids an ambiguous handler." },
    ],
  },
  /* ------------------------------------------------------------------ 5 */
  {
    id: "data-jpa", title: "Data access with Spring Data JPA",
    lead: "Map tables to objects, let repositories write the boring queries, and understand the persistence context well enough to avoid lost updates, lazy-loading crashes and the N+1 problem.",
    body: `<p><b>JPA</b> (Jakarta Persistence) is the specification for object-relational mapping; <b>Hibernate</b> is the implementation Boot uses. You annotate classes as <b>entities</b>, and an <code>EntityManager</code> loads and stores them. Its central idea is the <b>persistence context</b>: a per-transaction map of loaded entities that Hibernate watches and synchronises back to the database. <b>Spring Data JPA</b> sits on top and generates repository implementations from interfaces.</p>`,
    diagrams: [{ svg: D.flow([{ t: "Service", s: "@Transactional", c: "acc" }, { t: "Repository proxy", s: "Spring Data", c: "alt" }, { t: "EntityManager", s: "persistence context" }, { t: "Hibernate", s: "SQL + dirty checking", c: "vio" }, { t: "HikariCP", s: "connection pool" }, { t: "PostgreSQL" }]), caption: "The layers between your service and the database." }],
    sections: [
      {
        t: "Entities, the persistence context and dirty checking",
        body: `<p>An <code>@Entity</code> needs an <code>@Id</code> and a no-argument constructor (it can be <code>protected</code>). Inside a transaction, every entity you load is <b>managed</b>: Hibernate keeps it in the persistence context together with a snapshot of its loaded state. At commit, Hibernate compares each managed entity with its snapshot and issues an <code>UPDATE</code> for anything that changed. This is <b>dirty checking</b>, and it is why you do not need to call <code>save</code> after modifying a loaded entity.</p>`,
        code: { title: "Changing state without calling save()", java: R`
package com.example.docs;

import jakarta.persistence.*;

@Entity
@Table(name = "documents")
public class Document {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.DRAFT;

    protected Document() {}                 // for JPA

    public Document(String title) { this.title = title; }

    public void publish() { this.status = Status.PUBLISHED; }
    public Long getId() { return id; }
    public String getTitle() { return title; }
    public Status getStatus() { return status; }
}

@Service
class PublishService {
    private final DocumentRepository repository;

    PublishService(DocumentRepository repository) { this.repository = repository; }

    @Transactional
    public void publish(long id) {
        Document doc = repository.findById(id)
                .orElseThrow(() -> new DocumentNotFoundException(id));
        doc.publish();                       // no save() call
    }
}`, props: R`
spring.jpa.show-sql=true` },
        output: R`
Hibernate: select d1_0.id,d1_0.status,d1_0.title from documents d1_0 where d1_0.id=?
Hibernate: update documents set status=?,title=? where id=?`,
        works: `<p>The document was loaded inside the transaction, so it is managed. When <code>publish</code> returns, the transaction commits, Hibernate flushes, notices that <code>status</code> differs from the snapshot, and writes the update.</p>`,
        steps: [
          "The <code>@Transactional</code> proxy starts a transaction through <code>JpaTransactionManager</code>, which opens an <code>EntityManager</code> and binds it to the thread.",
          "<code>findById</code> runs a select, builds a <code>Document</code>, stores it in the persistence context keyed by id, and keeps a copy of its column values (the snapshot).",
          "<code>doc.publish()</code> only changes a Java field; no SQL is issued yet.",
          "At commit, Hibernate flushes: for each managed entity it compares current values with the snapshot and generates an <code>UPDATE</code> for dirty ones (by default all columns, which keeps statements cacheable).",
          "The JDBC transaction commits, the persistence context is closed, and the entity becomes <b>detached</b>: later changes to it are not tracked.",
        ],
        breaks: {
          t: "The same code without a transaction",
          lang: "java",
          code: R`
// @Transactional removed
public void publish(long id) {
    Document doc = repository.findById(id).orElseThrow(...);
    doc.publish();
}`,
          error: R`
Hibernate: select d1_0.id,d1_0.status,d1_0.title from documents d1_0 where d1_0.id=?
(no update: the status stays DRAFT, and no error is raised)`,
          why: `<p><code>findById</code> runs in its own short transaction inside the repository. When it returns, that transaction has ended (step 5), so the entity you hold is detached. Changing a detached entity changes only memory; there is no flush that would ever compare it with a snapshot.</p>`,
          fix: R`
@Transactional
public void publish(long id) {
    repository.findById(id).orElseThrow(...).publish();
}
// (calling repository.save(doc) would also work, by merging the detached copy,
//  but the transactional version is clearer and does one select instead of two)`,
        },
        warn: "Boot enables <code>spring.jpa.open-in-view</code> by default and logs a warning about it. It keeps the persistence context open for the whole web request so lazy loading works in controllers, but it holds a database connection for the request's full duration. Most production services set it to <code>false</code> and load what they need in the service layer.",
      },
      {
        t: "Repositories, derived queries and @Query",
        body: `<p>Extend <code>JpaRepository&lt;Document, Long&gt;</code> and you get <code>save</code>, <code>findById</code>, <code>findAll(Pageable)</code>, <code>delete</code> and more. Declare methods named by a grammar (<code>findBy</code>, property names, <code>And</code>/<code>Or</code>, <code>OrderBy</code>, <code>Top10</code>) and Spring Data derives the query. When the name gets long, write JPQL with <code>@Query</code>, or SQL with <code>nativeQuery = true</code>. Bulk updates and deletes need <code>@Modifying</code> and a transaction.</p>`,
        code: { title: "A repository that covers most needs", java: R`
public interface DocumentRepository extends JpaRepository<Document, Long> {

    List<Document> findByStatusOrderByCreatedAtDesc(Status status);

    Optional<Document> findBySlug(String slug);

    boolean existsBySlug(String slug);

    @Query("select d from Document d where d.status = :status and lower(d.title) like lower(concat('%', :q, '%'))")
    Page<Document> searchTitles(@Param("status") Status status, @Param("q") String q, Pageable pageable);

    @Modifying
    @Transactional
    @Query("update Document d set d.status = :status where d.updatedAt < :cutoff")
    int archiveOlderThan(@Param("status") Status status, @Param("cutoff") Instant cutoff);
}` },
        output: R`
-- findByStatusOrderByCreatedAtDesc(PUBLISHED)
Hibernate: select d1_0.id,d1_0.created_at,d1_0.slug,d1_0.status,d1_0.title,d1_0.updated_at from documents d1_0 where d1_0.status=? order by d1_0.created_at desc`,
        works: `<p>Spring Data parses the method name into a query tree (subject <code>find</code>, criterion <code>status = ?</code>, order by <code>createdAt desc</code>) and turns it into a JPA criteria query, which Hibernate renders as SQL. <code>@Query</code> methods use your JPQL instead, and a <code>Pageable</code> parameter adds ordering, limits and a count query.</p>`,
        steps: [
          "At startup, Spring Data creates a proxy implementing the interface, backed by <code>SimpleJpaRepository</code> for the inherited CRUD methods.",
          "For each declared method it builds a query: a derived query from the method name (checking every property exists on the entity) or the JPQL from <code>@Query</code>, validated by Hibernate.",
          "Errors in names or JPQL fail the application at startup, not at the first call.",
          "At call time, parameters are bound and the query runs on the current <code>EntityManager</code>. Inherited CRUD methods are transactional by default (read-only for reads); declared query methods get no transaction configuration of their own.",
        ],
        breaks: {
          t: "A bulk update without a transaction",
          lang: "java",
          code: R`
@Modifying
@Query("update Document d set d.status = :status where d.updatedAt < :cutoff")
int archiveOlderThan(@Param("status") Status status, @Param("cutoff") Instant cutoff);

// called from a scheduled job that is not @Transactional`,
          error: R`
org.springframework.dao.InvalidDataAccessApiUsageException: Executing an update/delete query
Caused by: jakarta.persistence.TransactionRequiredException: Executing an update/delete query`,
          why: `<p>Step 4: declared query methods are not transactional by themselves, and the caller had no transaction. JPA requires an active transaction for update and delete queries, so the <code>EntityManager</code> throws and Spring translates the exception.</p>`,
          fix: R`
@Modifying(clearAutomatically = true)   // also drop stale managed entities after the bulk update
@Transactional
@Query("update Document d set d.status = :status where d.updatedAt < :cutoff")
int archiveOlderThan(@Param("status") Status status, @Param("cutoff") Instant cutoff);`,
        },
        tip: "A typo in a derived query (<code>findByTitel</code>) fails at startup with <code>PropertyReferenceException: No property 'titel' found for type 'Document'</code>. Read the property name in the message and compare it with your entity's field names.",
      },
      {
        t: "Relationships, lazy loading and the N+1 problem",
        body: `<p>Relationships are mapped with <code>@ManyToOne</code>, <code>@OneToMany</code>, <code>@OneToOne</code> and <code>@ManyToMany</code>. The <code>fetch</code> attribute decides when the other side is loaded: <code>LAZY</code> (when first accessed, through a proxy or a lazy collection) or <code>EAGER</code> (immediately). Defaults differ: to-many is LAZY, to-one is EAGER. Mark <code>@ManyToOne</code> LAZY too and load what a use case needs explicitly. The <b>N+1 problem</b> appears when you load N parents with one query and then touch a lazy association on each: N more queries. Fix it by fetching the association in the first query with a <b>fetch join</b> or an <b>entity graph</b>.</p>`,
        code: { title: "Authors and books, loaded in one query", java: R`
@Entity
public class Author {
    @Id @GeneratedValue
    private Long id;
    private String name;

    @OneToMany(mappedBy = "author", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Book> books = new ArrayList<>();

    public void addBook(Book book) { books.add(book); book.setAuthor(this); }
    // getters
}

@Entity
public class Book {
    @Id @GeneratedValue
    private Long id;
    private String title;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id")
    private Author author;
    // getters and setter for author
}

public interface AuthorRepository extends JpaRepository<Author, Long> {
    @EntityGraph(attributePaths = "books")
    List<Author> findAllWithBooksBy();

    // equivalent JPQL:
    // @Query("select a from Author a left join fetch a.books")
}

@Transactional(readOnly = true)
public void report() {
    for (Author a : authorRepository.findAllWithBooksBy()) {
        System.out.println(a.getName() + ": " + a.getBooks().size());
    }
}` },
        output: R`
Hibernate: select a1_0.id,... from author a1_0 left join book b1_0 on a1_0.id=b1_0.author_id
Ada: 3
Grace: 2`,
        works: `<p>The entity graph tells Hibernate to load <code>books</code> together with the authors, so one SQL join returns everything and each author's collection is already initialised. Touching <code>getBooks()</code> issues no further queries.</p>`,
        steps: [
          "Without a hint, loading authors selects only the author table; each <code>books</code> field is a <code>PersistentBag</code> that knows its owner but holds no data yet.",
          "The first call on an uninitialised lazy collection asks the open session to load it: one <code>select ... from book where author_id=?</code> per author.",
          "A fetch join or entity graph adds a <code>left join</code> to the first query; Hibernate fills each collection from the joined rows and de-duplicates the parent rows.",
          "If the session is already closed when a lazy association is first touched, Hibernate cannot load it and throws <code>LazyInitializationException</code>.",
        ],
        breaks: {
          t: "Loading the parents, then touching each lazy collection",
          lang: "java",
          code: R`
@Transactional(readOnly = true)
public void report() {
    for (Author a : authorRepository.findAll()) {
        System.out.println(a.getName() + ": " + a.getBooks().size());
    }
}`,
          error: R`
Hibernate: select a1_0.id,a1_0.name from author a1_0
Hibernate: select b1_0.author_id,b1_0.id,b1_0.title from book b1_0 where b1_0.author_id=?
Hibernate: select b1_0.author_id,b1_0.id,b1_0.title from book b1_0 where b1_0.author_id=?
Hibernate: select b1_0.author_id,b1_0.id,b1_0.title from book b1_0 where b1_0.author_id=?
... one query per author: 1 + N round trips`,
          why: `<p>Step 2 happens inside the loop, once per author. With 500 authors that is 501 queries and 501 network round trips for one screen. It is easy to miss because each query is fast and the code looks innocent; it only shows in SQL logs or query metrics.</p>`,
          fix: R`
@EntityGraph(attributePaths = "books")
List<Author> findAllWithBooksBy();
// Or configure batch fetching so lazy collections load in groups:
// spring.jpa.properties.hibernate.default_batch_fetch_size=50`,
        },
        warn: "Two related traps. Touching a lazy association after the transaction ended throws <code>LazyInitializationException: failed to lazily initialize a collection of role: com.example.library.Author.books: could not initialize proxy - no Session</code>; load it in the service instead. And a collection fetch join combined with pagination makes Hibernate 6 log <code>HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory</code>, meaning it loaded every row and paged in memory. Page the parent ids first, then fetch their children.",
        fact: "Hibernate was started by Gavin King in 2001 as an alternative to EJB 2 entity beans. Its design heavily influenced the Java Persistence API, first standardised in 2006 as part of EJB 3.0.",
      },
      {
        t: "@Transactional: propagation, rollback rules and readOnly",
        body: `<p>Put <code>@Transactional</code> on public service methods that form one unit of work. <b>Propagation</b> decides what happens when a transaction already exists: <code>REQUIRED</code> (default) joins it; <code>REQUIRES_NEW</code> suspends it and starts an independent one (useful for an audit record that must survive a rollback). <b>Rollback rules</b>: by default the transaction rolls back on <code>RuntimeException</code> and <code>Error</code>, but <b>commits</b> on checked exceptions. <code>readOnly = true</code> lets Hibernate skip dirty checking and lets some drivers route to replicas.</p>`,
        code: { title: "Checkout with an independent audit record", java: R`
@Service
class CheckoutService {
    private final OrderRepository orders;
    private final InventoryService inventory;
    private final PaymentGateway payments;
    private final AuditService audit;
    // constructor omitted

    @Transactional
    public Order checkout(Cart cart) {
        Order order = orders.save(Order.from(cart));
        inventory.reserve(cart);                       // joins this transaction (REQUIRED)
        audit.record("checkout started " + order.getId());   // runs in its own transaction
        payments.charge(order);                        // throws PaymentDeclinedException (unchecked)
        return order;
    }
}

@Service
class AuditService {
    private final AuditRepository repository;
    AuditService(AuditRepository repository) { this.repository = repository; }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String event) {
        repository.save(new AuditEntry(event));
    }
}` },
        output: R`
payment declined:
  orders     -> rolled back (no row)
  inventory  -> rolled back (stock unchanged)
  audit_log  -> committed ("checkout started 7712")`,
        works: `<p>The order and the reservation share the outer transaction, so the unchecked payment exception rolls both back. The audit entry was written by a separate transaction that already committed before the payment failed, so it remains.</p>`,
        steps: [
          "The <code>CheckoutService</code> proxy sees no existing transaction and starts one (propagation <code>REQUIRED</code>).",
          "<code>InventoryService.reserve</code>, also <code>REQUIRED</code>, finds the existing transaction bound to the thread and joins it.",
          "<code>AuditService.record</code> with <code>REQUIRES_NEW</code> suspends the outer transaction, takes a second connection from the pool, commits its own transaction, and resumes the outer one.",
          "<code>charge</code> throws a <code>RuntimeException</code>; the interceptor checks the rollback rules, marks the transaction for rollback and rolls back the connection.",
        ],
        breaks: {
          t: "A checked exception commits the half-finished work",
          lang: "java",
          code: R`
public class PaymentDeclinedException extends Exception { ... }    // checked

@Transactional
public Order checkout(Cart cart) throws PaymentDeclinedException {
    Order order = orders.save(Order.from(cart));
    inventory.reserve(cart);
    payments.charge(order);          // throws the checked exception
    return order;
}`,
          error: R`
payment declined, but:
  orders     -> committed (a PENDING order with no payment)
  inventory  -> committed (stock reserved for nobody)`,
          why: `<p>Step 4 applies the default rule, inherited from EJB: checked exceptions are treated as expected business outcomes, so the interceptor <b>commits</b> before rethrowing. The caller sees the exception, but the database keeps the order and the reservation.</p>`,
          fix: R`
@Transactional(rollbackFor = Exception.class)
public Order checkout(Cart cart) throws PaymentDeclinedException { ... }
// or make PaymentDeclinedException extend RuntimeException`,
        },
        warn: "If an inner <code>REQUIRED</code> method throws a runtime exception that the outer method catches and swallows, the shared transaction is already marked rollback-only. The outer commit then fails with <code>UnexpectedRollbackException: Transaction silently rolled back because it has been marked as rollback-only</code>.",
      },
      {
        t: "Optimistic locking with @Version",
        body: `<p>Two users open the same document, both edit, both save. Without protection the second save silently overwrites the first: a <b>lost update</b>. <b>Optimistic locking</b> adds a version column: every update includes <code>where version = ?</code> and increments it. If another transaction changed the row in between, zero rows match, and Hibernate throws instead of overwriting. It costs nothing when there is no conflict, which is why it suits web applications better than holding database locks across user think time.</p>`,
        code: { title: "A versioned entity and a 409 for conflicts", java: R`
@Entity
@Table(name = "documents")
public class Document {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String title;

    @Version
    private long version;
    // ...
}

@RestControllerAdvice
class ConflictHandler {
    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    ProblemDetail conflict() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "The document was changed by someone else. Reload and try again.");
    }
}` },
        output: R`
Hibernate: update documents set title=?,version=? where id=? and version=?
-- second editor, still holding version 3:
org.hibernate.StaleObjectStateException: Row was updated or deleted by another transaction (or unsaved-value mapping was incorrect) : [com.example.docs.Document#42]
-> translated to ObjectOptimisticLockingFailureException -> HTTP 409`,
        works: `<p>The first editor's update matched <code>version = 3</code> and set it to 4. The second editor's update still says <code>version = 3</code>, matches no row, and Hibernate reports the stale state. The advice turns it into a 409 so the client can reload and merge.</p>`,
        steps: [
          "When the entity is loaded, its current <code>version</code> value is part of the snapshot.",
          "On flush of a dirty entity, Hibernate adds <code>and version=?</code> with the loaded value and sets the column to version + 1.",
          "It checks the JDBC update count. One row means success and the in-memory version is incremented.",
          "Zero rows means someone else changed or deleted it: Hibernate throws <code>StaleObjectStateException</code>, which Spring translates to <code>ObjectOptimisticLockingFailureException</code>, and the transaction rolls back.",
        ],
        breaks: {
          t: "No version column: the last write wins",
          lang: "java",
          code: R`
// Document has no @Version field.
// Editor A loads document 42 ("Refund policy"), Editor B loads it too.
// A saves title "Refund policy (EU)"; B saves title "Refund policy v2".`,
          error: R`
Hibernate: update documents set title=? where id=?      <- A
Hibernate: update documents set title=? where id=?      <- B
final title: "Refund policy v2"    (A's change is gone, nobody was told)`,
          why: `<p>Without step 2's version condition, the update matches by id alone and always succeeds. B's update was computed from data that was already out of date, and it overwrites A's change without any error.</p>`,
          fix: R`
@Version
private long version;     // plus a Flyway migration: alter table documents add column version bigint not null default 0
// For APIs, also send the version to clients (an ETag or a field) and require it back on PUT/PATCH,
// so a conflict is detected even across separate HTTP requests.`,
        },
      },
      {
        t: "Schema migrations with Flyway",
        body: `<p>Never let Hibernate create production tables (<code>ddl-auto=update</code> cannot rename columns, migrate data or be reviewed). Write <b>versioned SQL migrations</b> instead: <code>src/main/resources/db/migration/V1__create_documents.sql</code>, <code>V2__add_slug.sql</code>, and so on. Boot runs Flyway before JPA starts. Flyway records each applied migration and its checksum in the <code>flyway_schema_history</code> table and applies only the new ones, in version order. Set <code>spring.jpa.hibernate.ddl-auto=validate</code> so Hibernate checks that the entities match the migrated schema.</p>`,
        code: { title: "Two migrations", sql: R`
-- V1__create_documents.sql
create table documents (
    id         bigint generated always as identity primary key,
    title      varchar(200) not null,
    status     varchar(20)  not null,
    created_at timestamptz  not null default now(),
    updated_at timestamptz  not null default now(),
    version    bigint       not null default 0
);

-- V2__add_slug.sql
alter table documents add column slug varchar(120);
create unique index documents_slug_uk on documents (slug);`, props: R`
spring.jpa.hibernate.ddl-auto=validate
# Flyway runs automatically when flyway-core is on the classpath; scripts in classpath:db/migration` },
        output: R`
INFO ... o.f.core.internal.command.DbValidate   : Successfully validated 2 migrations (execution time 00:00.012s)
INFO ... o.f.core.internal.command.DbMigrate    : Current version of schema "public": 1
INFO ... o.f.core.internal.command.DbMigrate    : Migrating schema "public" to version "2 - add slug"
INFO ... o.f.core.internal.command.DbMigrate    : Successfully applied 1 migration to schema "public", now at version v2 (execution time 00:00.031s)`,
        works: `<p>The database was at version 1. Flyway validated that V1 is unchanged, saw that V2 is new, ran it in a transaction (PostgreSQL supports transactional DDL), and recorded it. Then Hibernate started and validated the entities against the real schema.</p>`,
        steps: [
          "<code>FlywayAutoConfiguration</code> creates a <code>Flyway</code> bean and a <code>FlywayMigrationInitializer</code>; JPA's <code>EntityManagerFactory</code> is made to depend on it, so migrations finish first.",
          "Flyway scans <code>classpath:db/migration</code> for files named <code>V&lt;version&gt;__&lt;description&gt;.sql</code> and computes a checksum of each.",
          "It reads <code>flyway_schema_history</code> and validates that every applied migration still has the same checksum.",
          "It applies pending migrations in version order and inserts a history row for each.",
          "Hibernate starts with <code>ddl-auto=validate</code> and fails fast if an entity maps a column or table that does not exist.",
        ],
        breaks: {
          t: "Editing a migration that has already been applied",
          lang: "sql",
          code: R`
-- V1__create_documents.sql, edited after it ran in staging:
create table documents (
    id    bigint generated always as identity primary key,
    title varchar(300) not null,          -- was varchar(200)
    ...`,
          error: R`
org.flywaydb.core.api.exception.FlywayValidateException: Validate failed: Migrations have failed validation
Migration checksum mismatch for migration version 1
-> Applied to database : 1381942372
-> Resolved locally    : -1021385529
Either revert the changes to the migration, or run repair to update the schema history.`,
          why: `<p>Step 3 compares the stored checksum of V1 with the file's current checksum. They differ, so Flyway knows that databases which already ran V1 do not have the schema the file now describes, and it stops the application rather than drift silently.</p>`,
          fix: R`
-- Revert V1 to exactly what was applied, then add a new migration:
-- V3__widen_document_title.sql
alter table documents alter column title type varchar(300);`,
        },
        tip: "Write migrations that old and new versions of the application can both run against (add a nullable column first, backfill, then add constraints in a later release). Rolling deployments run two versions side by side.",
      },
    ],
    scenario: `<p>A logistics company's shipment dashboard became slow as customers grew: one page took four seconds. Hibernate statistics showed 1,204 queries per request, the classic N+1 on <code>shipment.events</code>. An entity graph cut it to two queries. In the same review they found lost updates on shipment notes (no <code>@Version</code>) and a nightly cleanup job failing with <code>TransactionRequiredException</code>. They added versioning with a Flyway migration, turned the conflict into a 409 that the UI handles with a reload prompt, and wrapped the job in a transaction.</p>`,
    pitfalls: [
      "Modifying an entity outside a transaction and expecting it to be saved.",
      "Leaving <code>@ManyToOne</code> at its EAGER default and loading half the database per query.",
      "N+1 queries from touching lazy collections in a loop.",
      "Using <code>ddl-auto=update</code> or <code>create</code> against shared or production databases.",
      "Assuming checked exceptions roll back the transaction.",
      "No <code>@Version</code> on entities that several users edit.",
      "Editing a migration after it has been applied anywhere.",
    ],
    why: [
      ["Why does Hibernate update an entity you never saved?", "It is managed by the persistence context; at flush Hibernate compares it with its snapshot and writes the differences."],
      ["Why is optimistic locking preferred for web edits?", "It holds no locks while users think, costs nothing without conflicts, and turns a silent lost update into a detectable error."],
      ["Why do checked exceptions commit by default?", "Spring follows the EJB convention that checked exceptions are expected business outcomes; you opt in to rollback with rollbackFor."],
    ],
    recall: [
      ["What are the default fetch types?", "to-many associations are LAZY; @ManyToOne and @OneToOne are EAGER."],
      ["Two ways to fix N+1 for one query?", "A join fetch in JPQL or @EntityGraph(attributePaths = ...)."],
      ["What does REQUIRES_NEW do?", "Suspends the current transaction and runs the method in a new, independent one."],
      ["What does @Version add to an UPDATE?", "A where version = ? condition and an increment of the version column."],
      ["Where does Flyway record applied migrations?", "In the flyway_schema_history table, with a checksum for each."],
      ["What does spring.jpa.hibernate.ddl-auto=validate do?", "Checks at startup that entity mappings match the existing schema, without changing it."],
    ],
    quiz: [
      { q: "Inside a @Transactional method you load a Document and change its title, without calling save. What happens at commit?", choices: ["Nothing; save is required", "Hibernate issues an UPDATE because of dirty checking", "An exception because the entity is detached", "Hibernate inserts a second row"], answer: 1, explain: "Loaded entities are managed; at flush Hibernate compares them with their snapshots and updates the changed ones." },
      { q: "A service loads 100 orders and calls order.getItems().size() on each (items is LAZY). How many queries run?", choices: ["1", "2", "101", "100"], answer: 2, explain: "One for the orders plus one per order for its items: the N+1 problem." },
      { q: "A @Transactional method throws java.io.IOException (checked). With default settings the transaction is...", choices: ["Rolled back", "Committed", "Left open", "Rolled back only if readOnly is false"], answer: 1, explain: "By default only RuntimeException and Error trigger rollback. Use rollbackFor to include checked exceptions." },
      { q: "Two transactions update the same row of a @Version entity. The second one...", choices: ["Waits for a row lock and then overwrites", "Fails with an optimistic locking exception", "Silently does nothing", "Creates a new version row"], answer: 1, explain: "Its UPDATE includes the old version value, matches zero rows, and Hibernate throws StaleObjectStateException, translated by Spring to ObjectOptimisticLockingFailureException." },
    ],
  },
  ],
  cheats: [
    ["Register a bean", "@Component/@Service/@Repository/@RestController on your class, or a @Bean method in a @Configuration class"],
    ["Inject", "Constructor with final fields; one constructor needs no @Autowired"],
    ["Ambiguity", "@Qualifier(\"name\"), @Primary, or inject List&lt;T&gt; / Map&lt;String, T&gt;"],
    ["Lazy lookup", "ObjectProvider&lt;T&gt;.getObject() for prototypes or optional beans"],
    ["Proxy rule", "@Transactional, @Cacheable, @Async, @PreAuthorize only apply to calls through another bean, on non-private methods"],
    ["Profiles", "@Profile(\"prod\"), application-prod.yml, SPRING_PROFILES_ACTIVE=prod"],
    ["Typed config", "@ConfigurationProperties(prefix = \"app.x\") record + @ConfigurationPropertiesScan + @Validated"],
    ["Env var names", "app.ai.max-tokens -> APP_AI_MAXTOKENS"],
    ["Why did Boot configure X?", "Run with --debug and read the conditions evaluation report"],
    ["REST", "@RestController, @GetMapping(\"/{id}\"), @PathVariable, @RequestParam, @RequestBody, ResponseEntity.created(uri).body(dto)"],
    ["Errors", "@RestControllerAdvice + @ExceptionHandler returning ProblemDetail; spring.mvc.problemdetails.enabled=true"],
    ["Validation", "@Valid @RequestBody; constraints on record components; @Validated on services for method validation"],
    ["JPA", "@Transactional service methods; dirty checking flushes changes on commit; LAZY on @ManyToOne"],
    ["N+1 fix", "join fetch, @EntityGraph(attributePaths = \"...\"), or hibernate.default_batch_fetch_size"],
    ["Rollback", "Unchecked exceptions roll back; checked ones commit unless rollbackFor = Exception.class"],
    ["Security", "SecurityFilterChain bean with authorizeHttpRequests(...), anyRequest() last; PasswordEncoder from PasswordEncoderFactories"],
    ["JWT", "spring.security.oauth2.resourceserver.jwt.issuer-uri; scopes become SCOPE_ authorities"],
    ["Actuator", "management.endpoints.web.exposure.include=health,info,prometheus; probes at /actuator/health/liveness and /readiness"],
    ["Tests", "@WebMvcTest + MockMvc + @MockitoBean; @DataJpaTest; @SpringBootTest + Testcontainers @ServiceConnection"],
    ["Virtual threads", "spring.threads.virtual.enabled=true on Java 21+"],
  ],
  projects: [
    ["Document Q&A service", "A Spring Boot 3.5 API that stores documents in PostgreSQL (Flyway migrations, JPA), validates input, returns problem details, secures endpoints with JWT, and answers questions with Spring AI over a pgvector store. Ship it with Actuator probes, Prometheus metrics and Testcontainers tests."],
    ["Write a starter", "Package an LLM client as your own auto-configuration: @AutoConfiguration, @ConditionalOnMissingBean, a validated @ConfigurationProperties record, the AutoConfiguration.imports file, and a test that proves the application can override the bean."],
    ["N+1 hunt", "Seed 1,000 authors with 10 books each, turn on SQL logging and Hibernate statistics, find every N+1 in a sample API, and fix each with a fetch join, an entity graph or batch fetching. Record the query counts before and after."],
    ["Event-driven indexing", "When a document is uploaded, publish an event to Kafka; a listener chunks and embeds it and stores vectors. Add a dead-letter topic, idempotent processing, and a trace that spans the HTTP request and the consumer."],
    ["Production hardening", "Take any Spring Boot service and add: liveness and readiness groups, a separate management port, structured JSON logs with trace ids, a Grafana dashboard from Prometheus metrics, a buildpacks image, and a load test comparing platform and virtual threads."],
  ],
  resources: [
    ["Spring Boot reference documentation", "https://docs.spring.io/spring-boot/index.html", "The authoritative guide to auto-configuration, properties, Actuator and testing"],
    ["Spring Framework reference documentation", "https://docs.spring.io/spring-framework/reference/", "The container, AOP, transactions, Web MVC"],
    ["Spring Data JPA reference", "https://docs.spring.io/spring-data/jpa/reference/", "Repositories, query methods, projections"],
    ["Spring Security reference", "https://docs.spring.io/spring-security/reference/", "Architecture of the filter chain, OAuth2 resource server, CSRF and CORS"],
    ["Spring AI reference", "https://docs.spring.io/spring-ai/reference/", "ChatClient, embeddings, vector stores, structured output"],
    ["Spring Initializr", "https://start.spring.io", "Generate a project with the right starters"],
    ["Spring guides", "https://spring.io/guides", "Short, task-focused tutorials maintained by the Spring team"],
    ["Testcontainers", "https://testcontainers.com", "Real dependencies in Docker for integration tests"],
    ["Vlad Mihalcea's blog", "https://vladmihalcea.com", "Deep, practical articles on JPA, Hibernate and transaction performance"],
    ["RFC 9457: Problem Details for HTTP APIs", "https://www.rfc-editor.org/rfc/rfc9457", "The error format behind Spring's ProblemDetail"],
  ],
});
})();
