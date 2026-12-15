/* Subject: Spring Boot, part 2 (chapters 6-10). Appends to the subject registered in spring.js. */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subj("spring-boot").chapters.push(
  /* ------------------------------------------------------------------ 6 */
  {
    id: "security", title: "Spring Security: filters, users, JWT and method security",
    lead: "Spring Security is a chain of servlet filters in front of your controllers. Once you can picture that chain, authentication, authorization, JWT, CSRF and CORS all fall into place.",
    body: `<p>Two questions, always in this order. <b>Authentication</b>: who is calling? (a password, a session cookie, a bearer token). <b>Authorization</b>: is this caller allowed to do this? (roles, scopes, ownership). A failed authentication is <b>401 Unauthorized</b>; an authenticated caller who is not allowed gets <b>403 Forbidden</b>. Spring Security answers both questions in filters that run before the DispatcherServlet, and again, optionally, around individual methods.</p>`,
    diagrams: [{ svg: D.flow([{ t: "Tomcat" }, { t: "DelegatingFilterProxy", s: "a servlet filter" }, { t: "FilterChainProxy", s: "picks a chain", c: "vio" }, [{ t: "CorsFilter", c: "alt" }, { t: "CsrfFilter", c: "alt" }, { t: "Bearer/Basic auth", c: "alt" }, { t: "AuthorizationFilter", c: "alt" }], { t: "DispatcherServlet", c: "acc" }]), caption: "Security filters run before any controller. The first SecurityFilterChain whose matcher fits the request handles it." }],
    sections: [
      {
        t: "The security filter chain and Boot's defaults",
        body: `<p>Adding <code>spring-boot-starter-security</code> changes behaviour immediately: every endpoint requires authentication, HTTP Basic and a login form are enabled, and Boot creates one in-memory user named <code>user</code> with a random password printed at startup. All of this comes from one default <code>SecurityFilterChain</code> bean. The moment you declare your own <code>SecurityFilterChain</code>, Boot's default backs off and <b>your chain is the whole policy</b>.</p>`,
        code: { title: "What you get with just the starter", http: R`
$ curl -i http://localhost:8080/api/documents
HTTP/1.1 401
WWW-Authenticate: Basic realm="Realm"

$ curl -i -u user:8e557245-73e2-4286-969a-ff57fe326336 http://localhost:8080/api/documents
HTTP/1.1 200
Content-Type: application/json` },
        output: R`
Using generated security password: 8e557245-73e2-4286-969a-ff57fe326336

This generated password is for development use only. Your security configuration must be updated before running your application in production.`,
        works: `<p>The anonymous request reaches the authorization filter, which denies it; the exception translation filter turns that into a 401 with a Basic challenge. With credentials, the Basic authentication filter authenticates the user first, so authorization passes.</p>`,
        steps: [
          "Boot registers a <code>DelegatingFilterProxy</code> named <code>springSecurityFilterChain</code> with the servlet container; it delegates to the <code>FilterChainProxy</code> bean.",
          "<code>FilterChainProxy</code> asks each <code>SecurityFilterChain</code> whether it matches the request and runs the first one that does.",
          "Early filters load the <code>SecurityContext</code> and handle CORS and CSRF; authentication filters (<code>BasicAuthenticationFilter</code>, <code>BearerTokenAuthenticationFilter</code>) turn credentials into an <code>Authentication</code> and store it in the <code>SecurityContextHolder</code>.",
          "<code>ExceptionTranslationFilter</code> wraps the rest: an <code>AuthenticationException</code> or access denial for an anonymous user starts the entry point (401 or a redirect to login); an access denial for an authenticated user produces 403.",
          "<code>AuthorizationFilter</code>, last in the chain, checks the request against the rules from <code>authorizeHttpRequests</code>.",
        ],
        breaks: {
          t: "Your own chain without authorization rules",
          lang: "java",
          code: R`
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http.csrf(csrf -> csrf.disable());
    http.httpBasic(Customizer.withDefaults());
    return http.build();            // no authorizeHttpRequests(...)
}`,
          error: R`
$ curl -i http://localhost:8080/api/admin/users
HTTP/1.1 200                       <- anonymous access to an admin endpoint`,
          why: `<p>Declaring a <code>SecurityFilterChain</code> replaces Boot's default (step 2), and this chain has no <code>authorizeHttpRequests</code>, so step 5's <code>AuthorizationFilter</code> is never added. Basic authentication still works if credentials are sent, but nothing requires them. Every endpoint is public.</p>`,
          fix: R`
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http
        .authorizeHttpRequests(auth -> auth.anyRequest().authenticated())
        .httpBasic(Customizer.withDefaults())
        .csrf(csrf -> csrf.disable());
    return http.build();
}`,
        },
      },
      {
        t: "Authorization rules with the lambda DSL",
        body: `<p>Since Spring Security 6 you configure <code>HttpSecurity</code> with lambdas (the old <code>and()</code> chaining is gone). In <code>authorizeHttpRequests</code>, rules are checked <b>top to bottom and the first match wins</b>, so list specific paths first and finish with <code>anyRequest()</code>. <code>hasRole("ADMIN")</code> checks for the authority <code>ROLE_ADMIN</code>; <code>hasAuthority("x")</code> checks the exact string. A stateless API also sets the session policy to <code>STATELESS</code>.</p>`,
        code: { title: "A policy for a document API", java: R`
package com.example.docs.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class SecurityConfig {

    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/documents/**").hasAnyRole("USER", "ADMIN")
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .httpBasic(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(csrf -> csrf.disable());
        return http.build();
    }
}`, http: R`
$ curl -i http://localhost:8080/api/admin/users                    # no credentials
HTTP/1.1 401
$ curl -i -u alice:secret http://localhost:8080/api/admin/users    # alice has ROLE_USER only
HTTP/1.1 403
$ curl -i -u admin:secret http://localhost:8080/api/admin/users
HTTP/1.1 200 ` },
        works: `<p>Anonymous requests to the admin path fail authentication requirements (401). Alice is authenticated but lacks <code>ROLE_ADMIN</code>, so authorization fails (403). Health checks are public so that Kubernetes probes need no credentials.</p>`,
        steps: [
          "<code>authorizeHttpRequests</code> builds an ordered list of (request matcher, authorization manager) pairs.",
          "For each request, <code>AuthorizationFilter</code> walks the list and uses the manager of the first matcher that fits; later rules are not consulted.",
          "<code>hasRole(\"ADMIN\")</code> becomes an <code>AuthorityAuthorizationManager</code> checking for <code>ROLE_ADMIN</code> in the <code>Authentication</code>'s authorities.",
          "A denial for an anonymous user becomes 401 through the entry point; for an authenticated user, 403 through the access denied handler.",
        ],
        breaks: {
          t: "Putting anyRequest() before specific rules",
          lang: "java",
          code: R`
.authorizeHttpRequests(auth -> auth
    .anyRequest().authenticated()
    .requestMatchers("/api/admin/**").hasRole("ADMIN"))`,
          error: R`
java.lang.IllegalStateException: Can't configure requestMatchers after anyRequest`,
          why: `<p>Because of step 2's first-match rule, anything after <code>anyRequest()</code> could never be reached: every request already matched. Spring Security detects this while building the configuration and refuses to start, instead of silently letting every authenticated user into the admin area.</p>`,
          fix: R`
.authorizeHttpRequests(auth -> auth
    .requestMatchers("/api/admin/**").hasRole("ADMIN")
    .anyRequest().authenticated())`,
        },
        warn: "The order trap still exists between two specific rules: <code>.requestMatchers(\"/api/**\").authenticated()</code> placed before <code>.requestMatchers(\"/api/admin/**\").hasRole(\"ADMIN\")</code> lets every logged-in user into the admin area, and no exception warns you. Always order from most specific to least specific.",
      },
      {
        t: "Users, UserDetailsService and password hashing",
        body: `<p>For username and password login, Spring Security asks a <code>UserDetailsService</code> to load the user by name and a <code>PasswordEncoder</code> to compare the submitted password with the stored <b>hash</b>. Never store passwords, only hashes from a slow, salted algorithm. <code>PasswordEncoderFactories.createDelegatingPasswordEncoder()</code> encodes new passwords with BCrypt and stores them with a prefix (<code>{bcrypt}</code>), so you can move to a stronger algorithm later without breaking old hashes. Declaring your own <code>UserDetailsService</code> bean makes Boot drop its generated in-memory user.</p>`,
        code: { title: "Users from the database", java: R`
@Configuration
class UserConfig {

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    @Bean
    UserDetailsService userDetailsService(AppUserRepository repository) {
        return username -> repository.findByEmail(username)
                .map(u -> User.withUsername(u.getEmail())
                        .password(u.getPasswordHash())      // e.g. "{bcrypt}$2a$10$..."
                        .roles(u.getRole().name())          // "ADMIN" -> authority ROLE_ADMIN
                        .build())
                .orElseThrow(() -> new UsernameNotFoundException(username));
    }
}

// at registration:
String hash = passwordEncoder.encode(rawPassword);
System.out.println(hash.substring(0, 15) + "...");` },
        output: R`
{bcrypt}$2a$10$...`,
        works: `<p>On login, the authentication provider loads the user, reads the <code>{bcrypt}</code> prefix to pick the matching encoder, re-hashes the submitted password with the salt stored inside the hash, and compares. The hash format <code>$2a$10$</code> records the BCrypt variant and the cost factor 10 (2 to the 10th rounds).</p>`,
        steps: [
          "<code>BasicAuthenticationFilter</code> (or the form login filter) extracts the username and password into an unauthenticated token and passes it to the <code>AuthenticationManager</code>.",
          "<code>DaoAuthenticationProvider</code> calls <code>loadUserByUsername</code>; a missing user raises <code>UsernameNotFoundException</code>, reported to the client as bad credentials.",
          "<code>DelegatingPasswordEncoder.matches</code> reads the <code>{id}</code> prefix, delegates to the BCrypt encoder, and compares in constant time.",
          "On success, the provider builds an authenticated token holding the user's authorities; <code>roles(\"ADMIN\")</code> stored them as <code>ROLE_ADMIN</code>.",
        ],
        breaks: {
          t: "Mixing roles() with hasAuthority()",
          lang: "java",
          code: R`
// user built with .roles("ADMIN")       -> authority "ROLE_ADMIN"
.requestMatchers("/api/admin/**").hasAuthority("ADMIN")     // checks the literal string "ADMIN"`,
          error: R`
$ curl -i -u admin:secret http://localhost:8080/api/admin/users
HTTP/1.1 403 `,
          why: `<p>Step 4 stored the authority with the <code>ROLE_</code> prefix, but <code>hasAuthority</code> compares the exact string and finds no <code>ADMIN</code>. The admin authenticates successfully and is then forbidden.</p>`,
          fix: R`
.requestMatchers("/api/admin/**").hasRole("ADMIN")            // adds the ROLE_ prefix for you
// or .hasAuthority("ROLE_ADMIN")`,
        },
        fact: "BCrypt was published by Niels Provos and David Mazières at USENIX in 1999. Its cost factor makes hashing deliberately slow and can be raised as hardware gets faster; Spring's <code>BCryptPasswordEncoder</code> uses a default strength of 10.",
      },
      {
        t: "Stateless JWT authentication with OAuth2 Resource Server",
        body: `<p>Most APIs do not handle passwords at all. An identity provider (Keycloak, Auth0, Okta, Entra ID, Cognito) signs in the user and issues a <b>JWT access token</b>; the client sends it as <code>Authorization: Bearer &lt;token&gt;</code>; your API is a <b>resource server</b> that verifies the signature and claims on every request, with no session. With <code>spring-boot-starter-oauth2-resource-server</code>, one property (the issuer URI) is enough: Spring discovers the provider's public keys and validates expiry and issuer. By default the token's <code>scope</code> (or <code>scp</code>) claim becomes authorities prefixed with <code>SCOPE_</code>.</p>`,
        code: { title: "Scopes from the token protect the endpoints", yml: R`
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://auth.example.com/realms/docs`, java: R`
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(HttpMethod.GET, "/api/documents/**").hasAuthority("SCOPE_documents:read")
            .requestMatchers(HttpMethod.POST, "/api/documents/**").hasAuthority("SCOPE_documents:write")
            .anyRequest().authenticated())
        .oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults()))
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .csrf(csrf -> csrf.disable());          // no cookies are used for authentication
    return http.build();
}

@GetMapping("/api/me")
Map<String, Object> me(@AuthenticationPrincipal Jwt jwt) {
    return Map.of("subject", jwt.getSubject(), "scopes", jwt.getClaimAsString("scope"));
}`, http: R`
$ curl -i http://localhost:8080/api/documents -H "Authorization: Bearer $TOKEN"     # token expired an hour ago` },
        output: R`
HTTP/1.1 401
WWW-Authenticate: Bearer error="invalid_token", error_description="An error occurred while attempting to decode the Jwt: Jwt expired at 2026-12-15T09:00:00Z", error_uri="https://tools.ietf.org/html/rfc6750#section-3.1"`,
        works: `<p>The resource server verified the token's signature with the issuer's key, then its validators found that <code>exp</code> is in the past, so authentication failed with a standard RFC 6750 challenge. A valid token with <code>scope: "documents:read"</code> would become the authority <code>SCOPE_documents:read</code> and pass the GET rule.</p>`,
        steps: [
          "<code>BearerTokenAuthenticationFilter</code> extracts the token from the <code>Authorization</code> header.",
          "<code>JwtAuthenticationProvider</code> calls the <code>JwtDecoder</code>, which Boot built from <code>issuer-uri</code>: it fetches the provider's metadata and JSON Web Key Set, verifies the signature, and validates <code>exp</code>, <code>nbf</code> and <code>iss</code>.",
          "<code>JwtAuthenticationConverter</code> maps claims to authorities: each value of <code>scope</code>/<code>scp</code> becomes <code>SCOPE_value</code>.",
          "The resulting <code>JwtAuthenticationToken</code> goes into the <code>SecurityContext</code> for this request only; no session is created.",
          "Failures become 401 with a <code>WWW-Authenticate: Bearer</code> header describing the error.",
        ],
        breaks: {
          t: "Expecting roles from a custom claim to work automatically",
          lang: "java",
          code: R`
// The identity provider puts {"roles": ["ADMIN"]} in the token.
.requestMatchers("/api/admin/**").hasRole("ADMIN")
.oauth2ResourceServer(oauth -> oauth.jwt(Customizer.withDefaults()))`,
          error: R`
HTTP/1.1 403         <- valid token, admin user, still forbidden`,
          why: `<p>Step 3's default converter only reads <code>scope</code> and <code>scp</code>. The <code>roles</code> claim is ignored, so the authentication holds only <code>SCOPE_...</code> authorities and never <code>ROLE_ADMIN</code>.</p>`,
          fix: R`
@Bean
JwtAuthenticationConverter jwtAuthenticationConverter() {
    JwtGrantedAuthoritiesConverter roles = new JwtGrantedAuthoritiesConverter();
    roles.setAuthoritiesClaimName("roles");
    roles.setAuthorityPrefix("ROLE_");
    JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(roles);
    return converter;
}

// and wire it explicitly:
.oauth2ResourceServer(oauth -> oauth.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())))`,
        },
        tip: "Also check the token's audience, so a token issued for another API cannot be replayed against yours. And keep access tokens short-lived: a JWT cannot be revoked before it expires without extra machinery.",
      },
      {
        t: "Method security with @PreAuthorize",
        body: `<p>URL rules are coarse. Rules that depend on the data ("users can read their own documents, admins can read all") belong on service methods. Enable method security with <code>@EnableMethodSecurity</code>, then annotate methods with <code>@PreAuthorize</code> and a SpEL expression that can use the <code>authentication</code>, method parameters (by name, with <code>#</code>) and other beans. Like transactions, this is implemented with a proxy.</p>`,
        code: { title: "Owners and admins only", java: R`
@Configuration
@EnableMethodSecurity
class MethodSecurityConfig {
}

@Service
public class DocumentQueryService {

    @PreAuthorize("hasRole('ADMIN') or #ownerId == authentication.name")
    public List<DocumentResponse> listForOwner(String ownerId) {
        return repository.findByOwnerId(ownerId).stream().map(mapper::toResponse).toList();
    }
}` },
        output: R`
alice -> listForOwner("alice")  : 200 with alice's documents
alice -> listForOwner("bob")    : 403 (AccessDeniedException: Access Denied)
admin -> listForOwner("bob")    : 200 with bob's documents`,
        works: `<p>Before the method runs, the proxy evaluates the expression with the current <code>Authentication</code> and the actual argument. Alice asking for Bob's documents evaluates to false, so the method body never executes and the access-denied exception becomes a 403.</p>`,
        steps: [
          "<code>@EnableMethodSecurity</code> registers advisors for <code>@PreAuthorize</code>, <code>@PostAuthorize</code>, <code>@PreFilter</code> and <code>@PostFilter</code>.",
          "Beans with annotated methods are wrapped in proxies at <code>postProcessAfterInitialization</code>.",
          "On each call, the interceptor builds an evaluation context with <code>authentication</code>, the method arguments by parameter name, and bean references.",
          "If the expression is false it throws an <code>AccessDeniedException</code> (in recent versions the subclass <code>AuthorizationDeniedException</code>); in a web request the exception translation turns it into 403.",
        ],
        breaks: {
          t: "Forgetting @EnableMethodSecurity",
          lang: "java",
          code: R`
// no @EnableMethodSecurity anywhere
@PreAuthorize("hasRole('ADMIN') or #ownerId == authentication.name")
public List<DocumentResponse> listForOwner(String ownerId) { ... }`,
          error: R`
alice -> listForOwner("bob")    : 200 with bob's documents     <- data leak, no error`,
          why: `<p>Without step 1 nothing interprets <code>@PreAuthorize</code>: no advisor, no proxy, no check. The annotation is just metadata and the method runs for anyone who passed the URL rules.</p>`,
          fix: R`
@Configuration
@EnableMethodSecurity
class MethodSecurityConfig {
}
// Then write a test that calls the method as the wrong user and expects AccessDeniedException,
// so a missing configuration is caught in CI.`,
        },
      },
      {
        t: "CSRF and CORS, explained correctly",
        body: `<p><b>CSRF</b> (cross-site request forgery) exploits the fact that browsers attach cookies automatically: a malicious page can submit a form to your site and the victim's session cookie goes along. Spring Security's CSRF protection is on by default and requires a secret token on every state-changing request (POST, PUT, PATCH, DELETE). If your API authenticates with a bearer token in the <code>Authorization</code> header, the browser never attaches it automatically, so CSRF does not apply and disabling it is correct; if you use cookies, keep it on. <b>CORS</b> is unrelated: the browser's same-origin policy blocks JavaScript from reading responses from another origin unless the server allows it with <code>Access-Control-Allow-*</code> headers, checked through a <b>preflight</b> <code>OPTIONS</code> request. CORS protects users' browsers; it is not access control for your API (curl ignores it).</p>`,
        code: { title: "Allowing one front-end origin", java: R`
@Bean
CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration config = new CorsConfiguration();
    config.setAllowedOrigins(List.of("https://app.example.com"));
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
    config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", config);
    return source;
}

// in the SecurityFilterChain:
http.cors(Customizer.withDefaults());     // uses the CorsConfigurationSource bean, before authentication`, http: R`
$ curl -i -X OPTIONS http://localhost:8080/api/documents \
    -H 'Origin: https://app.example.com' \
    -H 'Access-Control-Request-Method: POST' \
    -H 'Access-Control-Request-Headers: authorization,content-type'` },
        output: R`
HTTP/1.1 200
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET,POST,PUT,DELETE
...`,
        works: `<p>The browser sends the preflight before the real cross-origin POST. Spring's <code>CorsFilter</code> runs before authentication (a preflight carries no credentials), matches the origin, method and headers against the configuration, and answers with the allow headers, so the browser proceeds with the real request.</p>`,
        steps: [
          "<code>http.cors(...)</code> adds a <code>CorsFilter</code> near the start of the chain, using the <code>CorsConfigurationSource</code> bean.",
          "For a preflight (an <code>OPTIONS</code> request with <code>Origin</code> and <code>Access-Control-Request-Method</code>), the filter validates it and responds directly, without reaching authentication.",
          "For an actual cross-origin request, it adds <code>Access-Control-Allow-Origin</code> to the response; the browser checks it before exposing the response to JavaScript.",
          "<code>CsrfFilter</code>, if enabled, ignores safe methods (GET, HEAD, TRACE, OPTIONS) and rejects other requests whose CSRF token is missing or wrong with 403.",
        ],
        breaks: {
          t: "A cookie-session app posting from JavaScript without the CSRF token",
          lang: "http",
          code: R`
# Form login is enabled, the browser has a JSESSIONID cookie, CSRF protection is on.
POST /api/notes HTTP/1.1
Cookie: JSESSIONID=4F1C...
Content-Type: application/json

{"text":"call the supplier"}`,
          error: R`
HTTP/1.1 403
(with DEBUG logging for org.springframework.security:)
Invalid CSRF token found for http://localhost:8080/api/notes`,
          why: `<p>Step 4: the request is a POST, the session cookie authenticates it, but no CSRF token header or parameter was sent. The filter cannot distinguish this from a forged request coming from another site, so it rejects it. A 403 that appears only on POST, PUT and DELETE is almost always CSRF.</p>`,
          fix: R`
// For a cookie-based browser app: keep CSRF on and send the token.
// Spring Security exposes it (for example as the XSRF-TOKEN cookie with
// CookieCsrfTokenRepository.withHttpOnlyFalse()); the front end copies it into the X-XSRF-TOKEN header.
// See the "Single-Page Applications" section of the Spring Security CSRF docs for the exact setup.

// For a pure bearer-token API with no cookies (as in the JWT example):
http.csrf(csrf -> csrf.disable());`,
        },
        warn: "Do not \"fix\" a 403 by disabling CSRF in an application that authenticates with cookies. That removes the protection exactly where it is needed.",
      },
    ],
    scenario: `<p>A healthcare scheduling API is consumed by a React app and by an AI assistant that books appointments for patients. The team uses Keycloak for login and makes the API a JWT resource server: the assistant's tokens carry only <code>appointments:read</code> and <code>appointments:write</code> scopes, admin endpoints require a <code>ROLE_ADMIN</code> mapped from the token's <code>roles</code> claim, and <code>@PreAuthorize("#patientId == authentication.name")</code> ensures a patient token cannot read another patient's records even if the assistant is tricked into asking. CORS allows only the React app's origin, CSRF is disabled because no cookies are used, and a test suite calls every endpoint as anonymous, patient and admin to pin the 401/403/200 matrix.</p>`,
    pitfalls: [
      "Declaring a SecurityFilterChain without <code>authorizeHttpRequests</code>, leaving everything open.",
      "Ordering rules from general to specific, so broad rules shadow admin rules.",
      "Confusing <code>hasRole(\"X\")</code> (checks ROLE_X) with <code>hasAuthority(\"X\")</code>.",
      "Disabling CSRF in a cookie-session application to make a 403 go away.",
      "Treating CORS as security for the API; it only governs what browsers let scripts read.",
      "Using <code>@PreAuthorize</code> without <code>@EnableMethodSecurity</code>, or on methods called through <code>this</code>.",
      "Storing passwords with a fast hash (SHA-256) or no hash at all.",
    ],
    why: [
      ["Why is CSRF protection unnecessary for a bearer-token API?", "Browsers attach cookies automatically but never an Authorization header, so a forged cross-site request cannot carry the caller's credentials."],
      ["Why does Spring store passwords with a {bcrypt} prefix?", "DelegatingPasswordEncoder uses the prefix to pick the right algorithm, so old hashes keep working while new ones use a stronger algorithm."],
      ["Why can authorization fail with 401 in one case and 403 in another?", "401 means the caller is not authenticated (or authentication failed); 403 means the caller is known but lacks permission."],
    ],
    recall: [
      ["Which filter makes the final URL authorization decision?", "AuthorizationFilter."],
      ["What authority does hasRole(\"ADMIN\") look for?", "ROLE_ADMIN."],
      ["What does the issuer-uri property configure?", "A JwtDecoder that discovers the provider's keys and validates signature, expiry and issuer."],
      ["How are JWT scopes mapped by default?", "Each value of the scope or scp claim becomes an authority SCOPE_value."],
      ["What enables @PreAuthorize?", "@EnableMethodSecurity."],
      ["What is a CORS preflight?", "An OPTIONS request the browser sends first to ask whether the cross-origin method and headers are allowed."],
    ],
    quiz: [
      { q: "An authenticated user without the required role calls an endpoint. What status do they get?", choices: ["401", "403", "404", "302 to /login"], answer: 1, explain: "They are authenticated, so this is an authorization failure: 403 Forbidden." },
      { q: "A token contains scope: \"documents:read\". Which rule allows it with the default converter?", choices: ["hasRole(\"documents:read\")", "hasAuthority(\"documents:read\")", "hasAuthority(\"SCOPE_documents:read\")", "hasScope(\"documents\")"], answer: 2, explain: "Scopes become authorities with the SCOPE_ prefix." },
      { q: "Which statement about CORS is correct?", choices: ["It stops attackers from calling your API with curl", "It is enforced by browsers to decide whether page scripts may read cross-origin responses", "It replaces CSRF protection", "It is only needed for GET requests"], answer: 1, explain: "CORS is a browser mechanism; non-browser clients ignore it entirely." },
      { q: "Your POST endpoints return 403 in a form-login app, while GET works. The most likely cause?", choices: ["Missing CORS configuration", "Missing CSRF token", "Wrong password encoder", "Method security without @EnableMethodSecurity"], answer: 1, explain: "CSRF protection checks only state-changing methods, so a token missing from POSTs gives exactly this pattern." },
    ],
  },
  /* ------------------------------------------------------------------ 7 */
  {
    id: "lombok-mapstruct-dtos", title: "Lombok, MapStruct and DTO design",
    lead: "Cut boilerplate without losing control: know exactly what Lombok generates, keep entities out of your API, and let MapStruct write the mapping code at compile time.",
    body: `<p>Both Lombok and MapStruct are <b>annotation processors</b>: they run inside <code>javac</code> during compilation, so there is no reflection or runtime cost. Lombok modifies the class being compiled (adding methods and constructors); MapStruct generates new source files (mapper implementations). Records, built into Java since 16, already remove most boilerplate for immutable DTOs.</p>`,
    sections: [
      {
        t: "What Lombok generates at compile time",
        body: `<p>The annotations you will see in nearly every Spring codebase: <code>@Getter</code>/<code>@Setter</code>, <code>@RequiredArgsConstructor</code> (a constructor for every <code>final</code> field, which makes constructor injection effortless), <code>@Slf4j</code> (a <code>private static final org.slf4j.Logger log</code>), <code>@ToString</code>, <code>@EqualsAndHashCode</code>, <code>@Builder</code>, and the bundles <code>@Data</code> (getters, setters, required-args constructor, toString, equals and hashCode) and <code>@Value</code> (the immutable variant).</p>`,
        code: { title: "A service with Lombok", java: R`
package com.example.ai;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class SummaryService {
    private final ChatGateway gateway;
    private final SummaryRepository repository;

    public Summary summarize(String text) {
        log.info("Summarizing {} characters", text.length());
        return repository.save(new Summary(gateway.summarize(text)));
    }
}` },
        output: R`
// What javac effectively compiles (the delombok view):
public class SummaryService {
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(SummaryService.class);
    private final ChatGateway gateway;
    private final SummaryRepository repository;

    public SummaryService(ChatGateway gateway, SummaryRepository repository) {
        this.gateway = gateway;
        this.repository = repository;
    }
    ...
}`,
        works: `<p>The class ends up with a single constructor taking both final fields, so Spring injects them without <code>@Autowired</code>, and a static SLF4J logger named after the class. Your source stays short, but the bytecode is the same as hand-written code.</p>`,
        steps: [
          "<code>javac</code> parses the source into an abstract syntax tree (AST) and runs annotation processors over it.",
          "Lombok's processor finds its annotations and edits the AST in place: it inserts the field, the constructor and the methods (using compiler internals, not the public processor API).",
          "Compilation continues on the modified tree, so later phases, and other code in the same compilation, see the generated members.",
          "The resulting <code>.class</code> file contains real methods; at runtime Lombok is not needed (its dependency is <code>optional</code> or <code>provided</code>).",
        ],
        breaks: {
          t: "MapStruct's processor configured, Lombok's forgotten",
          lang: "xml",
          code: R`
<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-compiler-plugin</artifactId>
    <configuration>
        <annotationProcessorPaths>
            <path>
                <groupId>org.mapstruct</groupId>
                <artifactId>mapstruct-processor</artifactId>
                <version>1.6.3</version>
            </path>
        </annotationProcessorPaths>
    </configuration>
</plugin>`,
          error: R`
[ERROR] /src/main/java/com/example/docs/DocumentService.java:[31,24] cannot find symbol
  symbol:   method getTitle()
  location: variable doc of type com.example.docs.Document`,
          why: `<p>Once <code>annotationProcessorPaths</code> is set, <code>javac</code> only runs the processors listed there and no longer discovers Lombok on the class path. Step 2 never happens, the getters do not exist, and every call to them fails to compile.</p>`,
          fix: R`
<annotationProcessorPaths>
    <path>
        <groupId>org.projectlombok</groupId>
        <artifactId>lombok</artifactId>
        <version>1.18.36</version>
    </path>
    <path>
        <groupId>org.projectlombok</groupId>
        <artifactId>lombok-mapstruct-binding</artifactId>
        <version>0.2.0</version>
    </path>
    <path>
        <groupId>org.mapstruct</groupId>
        <artifactId>mapstruct-processor</artifactId>
        <version>1.6.3</version>
    </path>
</annotationProcessorPaths>`,
        },
        tip: "Keep the Lombok version in the processor path the same as the dependency version. <code>lombok-mapstruct-binding</code> makes MapStruct wait until Lombok has generated the getters it needs to read.",
        fact: "Lombok (started in 2009 by Reinier Zwitserloot and Roel Spilker) changes classes by reaching into the compiler's internal AST, which the annotation processing API does not officially allow. That is why a new JDK release sometimes needs a new Lombok release before projects can upgrade.",
      },
      {
        t: "@Builder, defaults and when a record is better",
        body: `<p><code>@Builder</code> generates a fluent builder, handy for objects with many optional fields (request options, test fixtures). It has one famous trap with field initialisers, shown below. For simple immutable data carriers, prefer a <b>record</b>: it is part of the language, needs no tooling, and gives you a canonical constructor, accessors, <code>equals</code>, <code>hashCode</code> and <code>toString</code>. Lombok's <code>@Builder</code> also works on records when you want both.</p>`,
        code: { title: "Options with defaults", java: R`
import lombok.Builder;
import lombok.Getter;
import lombok.ToString;

@Getter
@ToString
@Builder
public class ChatOptions {
    private String model;
    @Builder.Default private double temperature = 0.2;
    @Builder.Default private int maxTokens = 1024;
}

System.out.println(ChatOptions.builder().model("gpt-small").build());` },
        output: R`
ChatOptions(model=gpt-small, temperature=0.2, maxTokens=1024)`,
        works: `<p><code>@Builder.Default</code> tells Lombok to keep the initialiser as the builder's default value: if you never call <code>.temperature(...)</code>, the built object still gets 0.2.</p>`,
        steps: [
          "Lombok generates a static nested <code>ChatOptionsBuilder</code> class with one field and one setter-style method per field.",
          "<code>build()</code> calls an all-arguments constructor with the builder's current values.",
          "For a field marked <code>@Builder.Default</code>, Lombok moves the initialiser into a static method and tracks whether the builder value was set; if not, <code>build()</code> uses the default.",
          "Without <code>@Builder.Default</code>, the builder field starts at Java's default (0, null, false), and that value is passed to the constructor, overriding the initialiser.",
        ],
        breaks: {
          t: "Field initialisers without @Builder.Default",
          lang: "java",
          code: R`
@Getter @ToString @Builder
public class ChatOptions {
    private String model;
    private double temperature = 0.2;
    private int maxTokens = 1024;
}`,
          error: R`
warning: @Builder will ignore the initializing expression entirely. If you want the initializing expression to serve as default, add @Builder.Default. If it is not supposed to be settable during building, make the field final.

ChatOptions(model=gpt-small, temperature=0.0, maxTokens=0)`,
          why: `<p>Step 4: the builder has its own fields that start at 0, and <code>build()</code> passes them to the constructor. The initialisers on the class are overwritten. With <code>maxTokens=0</code> the model call fails or returns nothing, far from the real cause, so read compiler warnings.</p>`,
          fix: R`
@Getter @ToString @Builder
public class ChatOptions {
    private String model;
    @Builder.Default private double temperature = 0.2;
    @Builder.Default private int maxTokens = 1024;
}`,
        },
      },
      {
        t: "Why @Data on JPA entities is risky",
        body: `<p><code>@Data</code> generates <code>equals</code>, <code>hashCode</code> and <code>toString</code> from <b>all fields</b>. On entities that causes three problems. A bidirectional relationship makes <code>toString</code> (and <code>hashCode</code>) recurse forever. Touching a lazy collection in <code>toString</code> triggers queries or a <code>LazyInitializationException</code>, for example when a debugger or a log line prints the entity. And <code>hashCode</code> changes when the database assigns the id, so an entity put in a <code>HashSet</code> before saving can no longer be found. Use <code>@Getter</code>/<code>@Setter</code> and write identity-based <code>equals</code> yourself.</p>`,
        code: { title: "A safe entity shape", java: R`
@Entity
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Author {
    @Id @GeneratedValue
    private Long id;
    private String name;

    @OneToMany(mappedBy = "author", cascade = CascadeType.ALL, orphanRemoval = true)
    @ToString.Exclude
    private List<Book> books = new ArrayList<>();

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Author other)) return false;
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();     // stable before and after the id is assigned
    }

    @Override
    public String toString() {
        return "Author(id=" + id + ", name=" + name + ")";
    }
}` },
        works: `<p>Equality is based on database identity, and only once an id exists. <code>hashCode</code> is constant per class, so it never changes during the entity's life and hash-based collections keep working. <code>toString</code> touches no associations, so logging an entity cannot trigger SQL or recursion.</p>`,
        steps: [
          "<code>@Data</code>'s generated <code>toString</code> concatenates every field, calling <code>toString</code> on referenced objects and collections.",
          "In a bidirectional mapping, <code>Author.toString</code> prints <code>books</code>, each <code>Book.toString</code> prints its <code>author</code>, which prints its <code>books</code> again.",
          "Each level adds stack frames until the thread's stack is exhausted.",
          "Generated <code>hashCode</code> follows the same field graph and recurses the same way, and it also includes the id, which changes from null to a value on persist.",
        ],
        breaks: {
          t: "@Data on both sides of a relationship",
          lang: "java",
          code: R`
@Entity @Data
public class Author { @Id @GeneratedValue Long id; String name;
    @OneToMany(mappedBy = "author") List<Book> books = new ArrayList<>(); }

@Entity @Data
public class Book { @Id @GeneratedValue Long id; String title;
    @ManyToOne Author author; }

log.debug("Loaded {}", author);`,
          error: R`
java.lang.StackOverflowError
	at java.base/java.util.AbstractCollection.toString(AbstractCollection.java:451)
	at java.base/java.lang.String.valueOf(String.java:4454)
	at com.example.library.Author.toString(Author.java:8)
	at java.base/java.lang.String.valueOf(String.java:4454)
	at com.example.library.Book.toString(Book.java:8)
	at java.base/java.lang.String.valueOf(String.java:4454)
	at java.base/java.lang.StringBuilder.append(StringBuilder.java:173)
	at java.base/java.util.AbstractCollection.toString(AbstractCollection.java:459)
	...`,
          why: `<p>Steps 1 to 3: the two generated <code>toString</code> methods call each other through the list until the stack overflows. It happens wherever the entity is turned into text: a log statement, a debugger, an exception message.</p>`,
          fix: R`
// Replace @Data with @Getter @Setter, exclude associations from toString,
// and write id-based equals/hashCode as in the example above.
@Entity @Getter @Setter
public class Book {
    ...
    @ManyToOne(fetch = FetchType.LAZY)
    @ToString.Exclude
    private Author author;
}`,
        },
      },
      {
        t: "Records as DTOs: never expose entities",
        body: `<p>A <b>DTO</b> (data transfer object) is the shape of data at a boundary: the request a client sends, the response it receives, the event on a topic. Keep them separate from entities. Returning entities leaks columns you never meant to publish, couples your API to your schema, and triggers lazy loading during JSON serialisation. Accepting entities as request bodies allows <b>mass assignment</b>: a client can set fields like <code>role</code> or <code>balance</code>. Records make DTOs nearly free to write.</p>`,
        code: { title: "Separate request, response and entity", java: R`
public record CreateUserRequest(@NotBlank String name, @NotBlank @Email String email,
                                @NotBlank @Size(min = 12) String password) {}

public record UserResponse(long id, String name, String email, Instant createdAt) {}

@PostMapping("/api/users")
ResponseEntity<UserResponse> create(@Valid @RequestBody CreateUserRequest request) {
    AppUser user = userService.register(request);     // hashes the password, sets role USER
    return ResponseEntity.status(HttpStatus.CREATED)
            .body(new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getCreatedAt()));
}` },
        output: R`
{"id":981,"name":"Ada","email":"ada@example.com","createdAt":"2026-12-15T10:15:30Z"}`,
        works: `<p>The client can only send what <code>CreateUserRequest</code> declares, so it cannot choose its own role. The response lists exactly four fields; adding a column to the table changes nothing for clients until you decide to add it to the record.</p>`,
        steps: [
          "Jackson deserialises the body into the request record; unknown properties such as <code>role</code> are ignored by Boot's default configuration.",
          "The service maps the request onto a new entity, setting server-controlled fields (role, password hash, timestamps) itself.",
          "The controller maps the saved entity to a response record.",
          "Jackson serialises the response record's components, and only those.",
        ],
        breaks: {
          t: "Returning the entity itself",
          lang: "java",
          code: R`
@GetMapping("/api/users/{id}")
AppUser get(@PathVariable long id) {
    return repository.findById(id).orElseThrow();
}`,
          error: R`
{"id":981,"name":"Ada","email":"ada@example.com","passwordHash":"{bcrypt}$2a$10$...","role":"USER",
 "failedLogins":0,"createdAt":"2026-12-15T10:15:30Z"}`,
          why: `<p>Jackson serialises every getter of the entity (step 4 applied to the wrong type). The password hash and internal counters are now public, and any field added to the entity next month will be public too. With lazy associations the serialiser may also trigger extra queries or fail outside a session.</p>`,
          fix: R`
@GetMapping("/api/users/{id}")
UserResponse get(@PathVariable long id) {
    AppUser u = repository.findById(id).orElseThrow(() -> new UserNotFoundException(id));
    return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getCreatedAt());
}`,
        },
      },
      {
        t: "MapStruct: compile-time mappers",
        body: `<p>Hand-written mapping code is repetitive and easy to get subtly wrong when fields are added. <b>MapStruct</b> generates it: you declare an interface with mapping methods, and the processor writes a plain Java implementation at compile time, matching properties by name and converting common types. With <code>componentModel = "spring"</code> the implementation is a <code>@Component</code> you can inject. Setting <code>unmappedTargetPolicy = ReportingPolicy.ERROR</code> turns a forgotten field into a compile error.</p>`,
        code: { title: "Entity to response", java: R`
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

public record DocumentResponse(Long id, String title, String authorName, Instant createdAt) {}

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface DocumentMapper {

    @Mapping(target = "authorName", source = "author.name")
    DocumentResponse toResponse(Document document);

    List<DocumentResponse> toResponses(List<Document> documents);
}` },
        output: R`
// target/generated-sources/annotations/.../DocumentMapperImpl.java (simplified)
@Component
public class DocumentMapperImpl implements DocumentMapper {

    @Override
    public DocumentResponse toResponse(Document document) {
        if ( document == null ) {
            return null;
        }
        String authorName = documentAuthorName( document );
        Long id = document.getId();
        String title = document.getTitle();
        Instant createdAt = document.getCreatedAt();
        return new DocumentResponse( id, title, authorName, createdAt );
    }
    ...
}`,
        works: `<p>MapStruct matched <code>id</code>, <code>title</code> and <code>createdAt</code> by name, followed the explicit <code>author.name</code> path (with null checks in a helper method), and called the record's constructor. It is ordinary code: fast, debuggable, and visible in <code>target/generated-sources</code>.</p>`,
        steps: [
          "The MapStruct processor sees <code>@Mapper</code> and reads the source and target types through the compiler's type model.",
          "For each target property (here, each record component) it looks for a source property with the same name, or an explicit <code>@Mapping</code>.",
          "It generates conversion code: nested paths with null checks, type conversions, and calls to other mapping methods (the list method reuses <code>toResponse</code>).",
          "Any target property with no source is reported according to <code>unmappedTargetPolicy</code>: ignored, a warning (the default) or an error.",
        ],
        breaks: {
          t: "A new target field with no source",
          lang: "java",
          code: R`
public record DocumentResponse(Long id, String title, String authorName,
                               Instant createdAt, String summary) {}   // summary added
// mapper unchanged, default policy (WARN)`,
          error: R`
[WARNING] /src/main/java/com/example/docs/DocumentMapper.java:[14,22] Unmapped target property: "summary".
(at runtime every response has "summary": null)`,
          why: `<p>Step 4: the entity has no <code>summary</code> property and no <code>@Mapping</code> explains where it comes from. With the default policy MapStruct only warns, passes null to the constructor, and the build succeeds. Clients silently receive nulls.</p>`,
          fix: R`
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)   // make it fail the build
public interface DocumentMapper {
    @Mapping(target = "authorName", source = "author.name")
    @Mapping(target = "summary", source = "aiSummary")     // or: ignore = true, if intentional
    DocumentResponse toResponse(Document document);
}`,
        },
      },
    ],
    scenario: `<p>A bank's internal customer API returned JPA entities directly. A security review found the response for <code>/customers/{id}</code> included an internal risk score and, through a lazy association serialised by Jackson, the customer's full transaction list: thousands of rows per call. The team introduced response records per use case, MapStruct mappers with <code>ReportingPolicy.ERROR</code>, and replaced <code>@Data</code> on entities with <code>@Getter</code> and id-based equality. Response sizes dropped by 95 percent, and adding a column to the table no longer changes the public API.</p>`,
    pitfalls: [
      "<code>@Data</code> on entities: recursive <code>toString</code>/<code>hashCode</code>, lazy loading in logs, unstable hash codes.",
      "Field initialisers ignored by <code>@Builder</code> without <code>@Builder.Default</code>.",
      "Configuring <code>annotationProcessorPaths</code> for MapStruct and forgetting Lombok.",
      "Returning entities from controllers or accepting them as request bodies.",
      "Leaving MapStruct's unmapped-target policy at WARN and shipping nulls.",
      "Using Lombok where a record says the same thing with no tooling.",
    ],
    why: [
      ["Why do Lombok and MapStruct have no runtime cost?", "Both run inside javac at compile time and produce ordinary bytecode or source; nothing is reflected or generated at runtime."],
      ["Why use id-based equals with a constant hashCode on entities?", "The id is the entity's identity but is null before persist; a constant hashCode stays stable across that change so hash-based collections keep working."],
      ["Why separate request and response DTOs from entities?", "To control exactly what clients can send and see, avoid mass assignment and lazy-loading surprises, and let the schema evolve without breaking the API."],
    ],
    recall: [
      ["What does @RequiredArgsConstructor generate?", "A constructor with a parameter for every final (and @NonNull) field."],
      ["What does @Slf4j add?", "private static final org.slf4j.Logger log = LoggerFactory.getLogger(TheClass.class)."],
      ["How do you keep a default value with @Builder?", "Annotate the field with @Builder.Default."],
      ["Where can you read MapStruct's generated code?", "In target/generated-sources/annotations."],
      ["How do you make MapStruct fail on unmapped fields?", "unmappedTargetPolicy = ReportingPolicy.ERROR on @Mapper (or in shared config)."],
    ],
    quiz: [
      { q: "A Lombok-annotated class compiles in the IDE but Maven reports cannot find symbol for every getter after MapStruct was added. Why?", choices: ["Lombok does not support Java 21", "annotationProcessorPaths lists only mapstruct-processor, so Lombok no longer runs", "MapStruct deletes the getters", "The getters must be written with @Getter(AccessLevel.PUBLIC)"], answer: 1, explain: "Once a processor path is configured, javac only runs those processors. Add Lombok (and lombok-mapstruct-binding) to it." },
      { q: "@Builder on a class with private int maxTokens = 1024 (no @Builder.Default). What is maxTokens after builder().build()?", choices: ["1024", "0", "null", "Compilation fails"], answer: 1, explain: "The builder field starts at 0 and is passed to the constructor; Lombok warns that the initializer is ignored." },
      { q: "Why does @Data on two entities with a bidirectional relationship cause StackOverflowError?", choices: ["Hibernate proxies recurse", "Generated toString/hashCode include the association, which includes the other side, and so on", "Jackson cannot serialise records", "Lombok generates recursive getters"], answer: 1, explain: "Each generated method visits all fields, including the collection whose elements point back to the owner." },
      { q: "With MapStruct's default policy, a target record gains a field that has no source. What happens?", choices: ["Compile error", "A warning, and the field is null at runtime", "MapStruct picks the closest field name", "A runtime exception on first use"], answer: 1, explain: "The default unmappedTargetPolicy is WARN; use ERROR to catch it at build time." },
    ],
  },
  /* ------------------------------------------------------------------ 8 */
  {
    id: "actuator-observability", title: "Production readiness: Actuator and observability",
    lead: "A service is not done when it works on your laptop. It must tell Kubernetes whether it is alive and ready, expose metrics, join distributed traces and write logs a machine can search.",
    body: `<p><b>Spring Boot Actuator</b> adds operational endpoints under <code>/actuator</code>: health, info, metrics, Prometheus scraping, environment, loggers, thread dumps. Underneath, Boot's observability is built on <b>Micrometer</b>: one <code>Observation</code> API that produces <b>metrics</b> (counts, timings) and, with Micrometer Tracing, <b>traces</b> (spans across services), which are then exported to systems such as Prometheus and an OpenTelemetry collector.</p>`,
    sections: [
      {
        t: "Actuator endpoints: exposure and protection",
        body: `<p>Endpoints must be both <b>available</b> and <b>exposed</b>. Over HTTP, only <code>health</code> is exposed by default; you add others with <code>management.endpoints.web.exposure.include</code>. Treat everything beyond health and info as sensitive: <code>env</code>, <code>configprops</code>, <code>heapdump</code> and <code>threaddump</code> reveal internals. A common production setup serves Actuator on a separate <b>management port</b> that is reachable only inside the cluster.</p>`,
        code: { title: "A sensible exposure", yml: R`
management:
  server:
    port: 8081                      # actuator only on an internal port
  endpoints:
    web:
      exposure:
        include: health,info,prometheus,metrics
  endpoint:
    health:
      show-details: when-authorized
  info:
    env:
      enabled: true                 # publish info.* properties
info:
  app:
    name: docs-api
    team: search-platform`, http: R`
$ curl http://localhost:8081/actuator/health
$ curl http://localhost:8081/actuator/info` },
        output: R`
{"status":"UP"}
{"app":{"name":"docs-api","team":"search-platform"}}`,
        works: `<p>Only the four listed endpoints are mapped, and only on port 8081. Health shows just the aggregate status to anonymous callers; details such as database checks appear only for authorised users. The info endpoint publishes the <code>info.*</code> properties because the env contributor was enabled.</p>`,
        steps: [
          "Actuator's auto-configuration creates an endpoint bean for each built-in endpoint whose technology is present (health always, Prometheus only when its registry is on the classpath).",
          "The web endpoint discoverer keeps the endpoints matched by <code>exposure.include</code> and not matched by <code>exposure.exclude</code>.",
          "Exposed endpoints are mapped under the base path <code>/actuator</code>.",
          "With <code>management.server.port</code> set, Boot starts a second embedded server in a child application context for the management endpoints.",
        ],
        breaks: {
          t: "Exposing everything on the public port",
          lang: "yml",
          code: R`
management:
  endpoints:
    web:
      exposure:
        include: "*"`,
          error: R`
$ curl -o heap.hprof https://api.example.com/actuator/heapdump
HTTP/1.1 200     (a full memory dump: connection strings, tokens and user data that were in memory)`,
          why: `<p>Step 2 now keeps every endpoint, and without a management port or security rules they are served to the internet. Since Boot 3.0 the <code>env</code> and <code>configprops</code> endpoints mask values by default, but a heap dump is raw memory, and <code>loggers</code> even lets callers change log levels.</p>`,
          fix: R`
management:
  server:
    port: 8081
  endpoints:
    web:
      exposure:
        include: health,info,prometheus
# and, if Actuator shares a port with the API, add a security rule:
# .requestMatchers(EndpointRequest.to("health", "info")).permitAll()
# .requestMatchers(EndpointRequest.toAnyEndpoint()).hasRole("OPS")`,
        },
      },
      {
        t: "Health groups, liveness and readiness probes",
        body: `<p>Kubernetes asks two different questions. <b>Liveness</b>: is the process broken beyond repair (deadlocked, out of memory)? If not live, the pod is restarted. <b>Readiness</b>: can it take traffic right now? If not ready, it is removed from the load balancer but left running. Boot models both as health groups at <code>/actuator/health/liveness</code> and <code>/actuator/health/readiness</code>, backed by the application's own availability state (automatically enabled on Kubernetes, or with <code>management.endpoint.health.probes.enabled=true</code>). Add checks of external dependencies to readiness at most, never to liveness.</p>`,
        code: { title: "A dependency check in readiness only", java: R`
@Component("llmProvider")
class LlmProviderHealthIndicator implements HealthIndicator {
    private final LlmClient client;

    LlmProviderHealthIndicator(LlmClient client) { this.client = client; }

    @Override
    public Health health() {
        try {
            long ms = client.ping();
            return Health.up().withDetail("latencyMs", ms).build();
        } catch (Exception e) {
            return Health.down(e).build();
        }
    }
}`, yml: R`
# application.yml
management:
  endpoint:
    health:
      probes:
        enabled: true
      group:
        readiness:
          include: readinessState,db,llmProvider

# deployment.yaml (Kubernetes)
livenessProbe:
  httpGet:
    path: /actuator/health/liveness
    port: 8080
readinessProbe:
  httpGet:
    path: /actuator/health/readiness
    port: 8080` },
        output: R`
$ curl localhost:8080/actuator/health/readiness
{"status":"DOWN"}           <- LLM provider unreachable: no new traffic, pod keeps running
$ curl localhost:8080/actuator/health/liveness
{"status":"UP"}`,
        works: `<p>When the LLM provider is down, readiness reports DOWN (HTTP 503), so Kubernetes stops routing to this pod, but liveness stays UP, so it is not restarted pointlessly. When the provider recovers, readiness turns UP and traffic returns.</p>`,
        steps: [
          "Boot registers every <code>HealthIndicator</code> bean as a contributor; the name comes from the bean name, without a <code>HealthIndicator</code> suffix.",
          "The liveness group contains only <code>livenessState</code> and the readiness group <code>readinessState</code> by default; your <code>include</code> adds contributors to a group.",
          "A request to a group endpoint runs its contributors and aggregates them: any DOWN makes the group DOWN, which maps to HTTP 503.",
          "<code>ApplicationAvailability</code> sets readiness to ACCEPTING_TRAFFIC only after startup completes and to REFUSING_TRAFFIC during graceful shutdown.",
        ],
        breaks: {
          t: "Putting an external dependency into liveness",
          lang: "yml",
          code: R`
management:
  endpoint:
    health:
      group:
        liveness:
          include: livenessState,db,llmProvider`,
          error: R`
Warning  Unhealthy  pod/docs-api-7f9c6  Liveness probe failed: HTTP probe failed with statuscode: 503
Normal   Killing    pod/docs-api-7f9c6  Container docs-api failed liveness probe, will be restarted
(every replica restarts in a loop while the LLM provider has an outage)`,
          why: `<p>Step 3 now makes liveness DOWN whenever the provider or database is unreachable. Kubernetes interprets that as "this process is broken" and restarts all replicas at once, which cannot fix an external outage and turns a partial degradation into a full one, plus a stampede of reconnects when the dependency returns.</p>`,
          fix: R`
management:
  endpoint:
    health:
      group:
        liveness:
          include: livenessState
        readiness:
          include: readinessState,db
# Consider leaving shared external dependencies out of readiness too,
# or every pod becomes unready at once and the service returns nothing at all.`,
        },
      },
      {
        t: "Metrics with Micrometer and Prometheus",
        body: `<p>Micrometer is a facade for metrics, the way SLF4J is for logging: you record to a <code>MeterRegistry</code>, and a registry implementation exports to Prometheus, Datadog, CloudWatch and others. Add <code>io.micrometer:micrometer-registry-prometheus</code> and expose the <code>prometheus</code> endpoint; Boot already records HTTP server and client requests, JVM memory and GC, the connection pool and more. Add your own <b>counters</b> (things that only go up), <b>timers</b> (durations and counts) and <b>gauges</b> (current values), with a small, fixed set of <b>tags</b>.</p>`,
        code: { title: "Counting LLM tokens and timing calls", java: R`
@Component
class LlmMetrics {
    private final Counter promptTokens;
    private final Counter completionTokens;
    private final Timer latency;

    LlmMetrics(MeterRegistry registry) {
        this.promptTokens = Counter.builder("llm.tokens").tag("type", "prompt")
                .description("Tokens sent to the model").register(registry);
        this.completionTokens = Counter.builder("llm.tokens").tag("type", "completion")
                .description("Tokens generated by the model").register(registry);
        this.latency = Timer.builder("llm.request").publishPercentileHistogram().register(registry);
    }

    <T> T record(Supplier<T> call, ToIntFunction<T> prompt, ToIntFunction<T> completion) {
        T result = latency.record(call);
        promptTokens.increment(prompt.applyAsInt(result));
        completionTokens.increment(completion.applyAsInt(result));
        return result;
    }
}` },
        output: R`
$ curl -s localhost:8081/actuator/prometheus | grep -E '^llm_tokens|uri="/api/documents/\{id\}"'
llm_tokens_total{type="completion"} 5120.0
llm_tokens_total{type="prompt"} 18734.0
http_server_requests_seconds_count{error="none",exception="none",method="GET",outcome="SUCCESS",status="200",uri="/api/documents/{id}"} 42`,
        works: `<p>Each meter is identified by its name and tags. The Prometheus registry converts dotted names to Prometheus conventions (<code>llm.tokens</code> becomes <code>llm_tokens_total</code> for a counter), and Prometheus scrapes the endpoint every few seconds. The HTTP metric uses the URI <i>template</i>, so all document ids share one time series.</p>`,
        steps: [
          "Boot auto-configures a <code>PrometheusMeterRegistry</code> and binds JVM, system, pool and web metrics to it.",
          "Each <code>register</code> call returns the meter for that name plus tag set, creating it once; every distinct tag combination is a separate time series held in memory.",
          "Spring MVC's observation filter times each request and tags it with method, status, outcome, exception and the matched URI template.",
          "On scrape, the registry writes all meters in the Prometheus text format.",
        ],
        breaks: {
          t: "Unbounded tag values from string-built URLs",
          lang: "java",
          code: R`
// outgoing calls with the id concatenated into the URI
restClient.get().uri("/v1/models/" + modelId + "/usage?user=" + userId).retrieve().body(Usage.class);`,
          error: R`
WARN ... : Reached the maximum number of URI tags for 'http.client.requests'. Are you using 'uriVariables'?`,
          why: `<p>Step 2: the client observation uses the URI template as a tag, but there is no template here, only a fully built string, so every user and model creates a new time series. Boot caps the number of URI tags (100 by default) and then denies new ones with this warning, but by then dashboards are noisy and memory has grown. Tags must have low cardinality: never user ids, prompts or raw URLs.</p>`,
          fix: R`
restClient.get()
        .uri("/v1/models/{model}/usage?user={user}", modelId, userId)
        .retrieve()
        .body(Usage.class);
// the tag is now the template "/v1/models/{model}/usage?user={user}" for every call`,
        },
        fact: "Micrometer was created at Pivotal and describes itself with the line \"Think SLF4J, but for observability\": like SLF4J for logs, it lets libraries instrument themselves once while each application chooses the backend.",
      },
      {
        t: "Distributed tracing with Micrometer Tracing and OpenTelemetry",
        body: `<p>A trace follows one request across services: the API, the embedding service, the vector database, the LLM provider. Each step is a <b>span</b> with a start, a duration and tags; spans share a <b>trace id</b> propagated in the W3C <code>traceparent</code> header. In Boot 3, add <code>io.micrometer:micrometer-tracing-bridge-otel</code> and <code>io.opentelemetry:opentelemetry-exporter-otlp</code>, point the exporter at an OpenTelemetry collector, and every incoming request, outgoing <code>RestClient</code> call and JDBC operation (with suitable instrumentation) becomes a span. Boot also adds the trace and span ids to every log line.</p>`,
        code: { title: "Tracing a RAG request", yml: R`
spring:
  application:
    name: docs-api
management:
  tracing:
    sampling:
      probability: 1.0            # sample everything in dev; lower in production
  otlp:
    tracing:
      endpoint: http://otel-collector:4318/v1/traces`, java: R`
@Service
class AnswerService {
    private final ObservationRegistry observations;
    private final LlmClient llm;
    // constructor omitted

    String answer(String model, String prompt) {
        return Observation.createNotStarted("llm.call", observations)
                .lowCardinalityKeyValue("model", model)
                .observe(() -> llm.complete(model, prompt));
    }
}` },
        output: R`
2026-12-15T10:15:30.123Z  INFO 4242 --- [docs-api] [nio-8080-exec-1] [66f1c2e0a9d4b7e3c1f0a2b3c4d5e6f7-1a2b3c4d5e6f7a8b] c.e.docs.web.AskController : Answering question for document 42`,
        works: `<p>The incoming request started a trace; the custom observation added an <code>llm.call</code> span (and a timer metric of the same name) with a <code>model</code> tag; the trace and span ids appear in brackets in the log line, so you can jump from a log entry to the whole trace in your tracing UI.</p>`,
        steps: [
          "The server observation filter reads an incoming <code>traceparent</code> header or starts a new trace, and puts the trace context in scope for the request thread.",
          "<code>Observation.observe</code> starts a child span, runs the code, records errors, and stops the span; the same observation also produces a timer metric.",
          "The auto-configured <code>RestClient.Builder</code> injects <code>traceparent</code> into outgoing requests, so the next service continues the same trace.",
          "Finished spans are batched and exported over OTLP to the collector, which forwards them to a backend (Tempo, Jaeger, Zipkin, a vendor).",
          "The logging integration puts <code>traceId</code> and <code>spanId</code> into the MDC, and Boot's default log pattern prints them.",
        ],
        breaks: {
          t: "Wondering why most requests have no trace",
          lang: "yml",
          code: R`
# no management.tracing.sampling.probability set
management:
  otlp:
    tracing:
      endpoint: http://otel-collector:4318/v1/traces`,
          error: R`
(the slow request you are investigating has a trace id in the logs, but the tracing UI shows "trace not found";
 only about 1 in 10 requests is exported)`,
          why: `<p>Boot's default sampling probability is 0.1. The sampling decision is made at step 1 when the trace starts: nine out of ten traces still get ids for log correlation but are never exported in step 4.</p>`,
          fix: R`
management:
  tracing:
    sampling:
      probability: 1.0
# In high-traffic production, keep head sampling lower and let the collector do tail sampling
# (keep all errors and slow traces), rather than exporting everything.`,
        },
        warn: "A client built with <code>RestClient.create()</code> or <code>new RestTemplate()</code> bypasses Boot's builder and does not propagate the trace header, so the downstream service starts a disconnected trace. Always build clients from the injected builder.",
      },
      {
        t: "Structured logging",
        body: `<p>Logs read by people are text; logs read by machines (Elasticsearch, Loki, Cloud Logging) should be <b>JSON</b>, one object per line, with fields you can filter on. Spring Boot 3.4 added built-in structured logging: set <code>logging.structured.format.console</code> to <code>ecs</code> (Elastic Common Schema), <code>logstash</code> or <code>gelf</code>. MDC entries such as the trace id become fields, and SLF4J's fluent API lets you add key-value pairs. Log with placeholders (<code>log.info("... {}", x)</code>), never with string concatenation, and never log secrets or full prompts containing personal data.</p>`,
        code: { title: "JSON logs with fields", yml: R`
logging:
  structured:
    format:
      console: logstash`, java: R`
log.atInfo()
   .setMessage("Answered question")
   .addKeyValue("documentId", documentId)
   .addKeyValue("model", model)
   .addKeyValue("promptTokens", usage.promptTokens())
   .log();` },
        output: R`
{"@timestamp":"2026-12-15T10:15:30.123Z","@version":"1","message":"Answered question","logger_name":"com.example.docs.ai.AnswerService","thread_name":"http-nio-8080-exec-1","level":"INFO","level_value":20000,"traceId":"66f1c2e0a9d4b7e3c1f0a2b3c4d5e6f7","spanId":"1a2b3c4d5e6f7a8b","documentId":42,"model":"gpt-small","promptTokens":1874}
(fields shown on one line; the exact set and order depend on the format and version)`,
        works: `<p>Each event becomes one JSON line. Your log platform can now answer "all INFO events for document 42 with more than 1,500 prompt tokens in the last hour" or jump to the trace, without fragile regular expressions over text.</p>`,
        steps: [
          "Boot configures Logback (the default backend) with a structured encoder for the console when the property is set.",
          "Each SLF4J call creates a logging event with level, logger, thread, message, MDC map and key-value pairs.",
          "The formatter writes standard fields for the chosen schema, then MDC entries (trace and span ids from the tracing integration) and the key-value pairs.",
          "The container runtime collects stdout, and the log shipper parses each line as JSON.",
        ],
        breaks: {
          t: "Printing with System.out",
          lang: "java",
          code: R`
System.out.println("Answered question for doc " + documentId + " with model " + model);`,
          error: R`
{"@timestamp":"2026-12-15T10:15:30.120Z", ... ,"message":"Calling model"}
Answered question for doc 42 with model gpt-small
{"@timestamp":"2026-12-15T10:15:30.130Z", ... ,"message":"Request completed"}`,
          why: `<p><code>System.out</code> bypasses step 2 entirely: no level, no logger, no trace id, no fields, and the line is not JSON, so the log shipper either drops it or stores it as an unparsed blob. It also cannot be turned off by configuration.</p>`,
          fix: R`
log.atInfo().setMessage("Answered question")
   .addKeyValue("documentId", documentId)
   .addKeyValue("model", model)
   .log();`,
        },
      },
    ],
    scenario: `<p>An e-commerce search team's p99 latency doubled every evening. Prometheus showed the <code>http_server_requests</code> histogram rising only for <code>/api/search</code>, and the custom <code>llm.request</code> timer, tagged by model, showed the re-ranking model's latency tripling at peak. A trace from the slow window showed 80 percent of the time in the call to the re-ranker, and the structured logs for that trace id showed retries. The fix was a timeout plus a fallback to the cheaper ranking. Meanwhile, a review moved the vector database health check out of liveness, after it had caused a full restart loop during a short database failover.</p>`,
    pitfalls: [
      "Exposing all Actuator endpoints on a public port.",
      "Including databases or external APIs in the liveness group.",
      "High-cardinality metric tags: user ids, prompts, raw URLs.",
      "Building HTTP clients without Boot's builder, which loses metrics and trace propagation.",
      "Forgetting the default 10 percent trace sampling.",
      "Logging with <code>System.out</code> or string concatenation, or logging secrets and personal data.",
    ],
    why: [
      ["Why separate liveness from readiness?", "Liveness failures restart the pod; readiness failures only stop traffic. External outages should never cause restarts that cannot fix them."],
      ["Why must metric tags have low cardinality?", "Each distinct tag combination is a separate time series in memory and in the monitoring backend; unbounded values exhaust both."],
      ["Why is Micrometer's Observation API useful?", "One instrumentation point produces both a metric and a span, so timings and traces stay consistent."],
    ],
    recall: [
      ["Which Actuator endpoint is exposed over HTTP by default?", "Only health."],
      ["Which property exposes more endpoints?", "management.endpoints.web.exposure.include."],
      ["What are the probe endpoints?", "/actuator/health/liveness and /actuator/health/readiness."],
      ["Which dependency adds the Prometheus endpoint?", "io.micrometer:micrometer-registry-prometheus."],
      ["What is Boot's default trace sampling probability?", "0.1 (10 percent)."],
      ["How do you switch on JSON console logs in Boot 3.4+?", "logging.structured.format.console=ecs, logstash or gelf."],
    ],
    quiz: [
      { q: "The database is down for two minutes. Which probe configuration avoids needless restarts?", choices: ["db in liveness and readiness", "db in liveness only", "db in readiness only (or neither), never in liveness", "Disable both probes"], answer: 2, explain: "A restart cannot fix the database. Readiness can remove traffic without killing the pod." },
      { q: "Which tag is safe on a request counter?", choices: ["userId", "prompt text", "HTTP status code", "full request URL with query string"], answer: 2, explain: "Status has a small fixed set of values; the others are unbounded." },
      { q: "Most requests have trace ids in their logs but no trace in the tracing backend. The likely reason?", choices: ["The OTLP exporter is missing", "The default sampling probability of 0.1", "Logs and traces use different clocks", "Virtual threads disable tracing"], answer: 1, explain: "Unsampled traces still carry ids for log correlation but are not exported." },
      { q: "Which client propagates the trace context automatically in Spring Boot?", choices: ["RestClient.create()", "new RestTemplate()", "A RestClient built from the injected RestClient.Builder", "java.net.HttpURLConnection"], answer: 2, explain: "The auto-configured builder carries the observation registry that adds the traceparent header." },
    ],
  },
  /* ------------------------------------------------------------------ 9 */
  {
    id: "testing", title: "Testing Spring Boot applications",
    lead: "Fast unit tests for logic, focused slice tests for the web and data layers, and a few realistic integration tests against real infrastructure in containers.",
    body: `<p><code>spring-boot-starter-test</code> brings JUnit 5, AssertJ, Mockito, JSONassert, JsonPath and Spring's test support. The art is choosing how much of the application each test starts. A plain unit test starts nothing. A <b>slice</b> (<code>@WebMvcTest</code>, <code>@DataJpaTest</code>) starts only one layer. <code>@SpringBootTest</code> starts everything. Spring caches application contexts between test classes with the same configuration, so a well-organised suite starts each kind of context only once.</p>`,
    diagrams: [{ svg: D.stack([{ t: "Unit tests", s: "plain JUnit + Mockito, milliseconds, many", c: "acc" }, { t: "Slice tests", s: "@WebMvcTest, @DataJpaTest", c: "alt" }, { t: "Integration tests", s: "@SpringBootTest + Testcontainers", c: "vio" }, { t: "End-to-end", s: "few, deployed environment" }]), caption: "The test pyramid for a service: most tests at the bottom, each layer slower and fewer." }],
    sections: [
      {
        t: "Unit tests without Spring",
        body: `<p>Business rules (pricing, chunking, prompt building, permission logic) should be testable with <code>new</code> and no container at all. Constructor injection makes this natural: pass a Mockito mock or a hand-written fake into the constructor. These tests run in milliseconds and pinpoint failures. If a class is hard to test this way, that is usually a design signal.</p>`,
        code: { title: "Testing a pricing rule", java: R`
package com.example.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class PricingService {
    private static final long MILLION = 1_000_000L;
    private static final BigDecimal VOLUME_DISCOUNT = new BigDecimal("0.90");
    private final PriceRepository repository;

    public PricingService(PriceRepository repository) {
        this.repository = repository;
    }

    /** Price per million tokens; 10 percent off above one million tokens. */
    public BigDecimal quote(String model, long tokens) {
        BigDecimal perMillion = repository.basePrice(model);
        BigDecimal price = perMillion.multiply(BigDecimal.valueOf(tokens))
                .divide(BigDecimal.valueOf(MILLION), 4, RoundingMode.HALF_UP);
        if (tokens > MILLION) {
            price = price.multiply(VOLUME_DISCOUNT);
        }
        return price.setScale(2, RoundingMode.HALF_UP);
    }
}

class PricingServiceTest {
    @Test
    void appliesVolumeDiscountAboveOneMillionTokens() {
        PriceRepository repo = mock(PriceRepository.class);
        given(repo.basePrice("gpt-small")).willReturn(new BigDecimal("0.50"));
        PricingService service = new PricingService(repo);

        assertThat(service.quote("gpt-small", 2_000_000)).isEqualByComparingTo("0.90");
        assertThat(service.quote("gpt-small", 500_000)).isEqualByComparingTo("0.25");
    }
}` },
        output: R`
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.21 s -- in com.example.pricing.PricingServiceTest`,
        works: `<p>The test creates the service directly with a mock repository and checks the arithmetic: 2 million tokens at 0.50 per million is 1.00, minus 10 percent is 0.90; half a million tokens is 0.25 with no discount. No Spring context is started.</p>`,
        steps: [
          "JUnit discovers the test class and creates a new instance for the test method.",
          "Mockito generates a mock class implementing <code>PriceRepository</code>; <code>given(...).willReturn(...)</code> records a stubbed answer.",
          "The service is constructed with the mock and called like any other object.",
          "AssertJ's <code>isEqualByComparingTo</code> compares <code>BigDecimal</code> values with <code>compareTo</code>, so scale differences such as 0.9 and 0.90 do not matter.",
        ],
        breaks: {
          t: "Field injection makes the class untestable without Spring",
          lang: "java",
          code: R`
@Service
public class PricingService {
    @Autowired
    private PriceRepository repository;      // field injection, no constructor
    ...
}

// test
PricingService service = new PricingService();
service.quote("gpt-small", 2_000_000);`,
          error: R`
java.lang.NullPointerException: Cannot invoke "com.example.pricing.PriceRepository.basePrice(String)" because "this.repository" is null`,
          why: `<p>Outside a container nothing performs field injection, and there is no constructor to pass the mock through. The test must either start Spring (slow) or use reflection to set a private field (brittle).</p>`,
          fix: R`
@Service
public class PricingService {
    private final PriceRepository repository;
    public PricingService(PriceRepository repository) { this.repository = repository; }
}
// new PricingService(mock(PriceRepository.class)) now works`,
        },
      },
      {
        t: "@WebMvcTest, MockMvc and @MockitoBean",
        body: `<p><code>@WebMvcTest(DocumentController.class)</code> starts only the web layer: the controller, <code>@ControllerAdvice</code> classes, Jackson, converters, filters and Spring Security if present, but no services, repositories or database. <code>MockMvc</code> sends requests through the real DispatcherServlet without a network. Collaborators are replaced with <code>@MockitoBean</code>, introduced in Spring Framework 6.2 (Spring Boot 3.4) to replace Boot's <code>@MockBean</code>, which is deprecated since 3.4.</p>`,
        code: { title: "Testing status codes and JSON", java: R`
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(DocumentController.class)
class DocumentControllerTest {

    @Autowired MockMvc mvc;
    @MockitoBean DocumentService service;

    @Test
    void unknownDocumentIs404ProblemDetail() throws Exception {
        given(service.get(42L)).willThrow(new DocumentNotFoundException(42L));

        mvc.perform(get("/api/documents/42"))
           .andExpect(status().isNotFound())
           .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
           .andExpect(jsonPath("$.detail").value("Document 42 not found"));
    }
}` },
        output: R`
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 1.4 s -- in com.example.docs.web.DocumentControllerTest`,
        works: `<p>The slice contains the controller and the <code>@RestControllerAdvice</code>, so the real exception mapping runs. The service is a Mockito mock registered as a bean in the test context, and MockMvc exercises routing, argument binding, the advice and JSON serialisation.</p>`,
        steps: [
          "<code>@WebMvcTest</code> disables full auto-configuration and imports only the MVC-related auto-configurations; component scanning is filtered to web components (controllers, advice, converters, filters).",
          "<code>@MockitoBean</code> registers a mock of <code>DocumentService</code> in the context, replacing any existing bean of that type, and resets it after each test.",
          "<code>MockMvc</code> builds a mock HTTP request and passes it through the filter chain and DispatcherServlet in the same thread.",
          "Result matchers inspect the mock response: status, headers, and the body through JsonPath.",
        ],
        breaks: {
          t: "Forgetting to mock a collaborator",
          lang: "java",
          code: R`
@WebMvcTest(DocumentController.class)
class DocumentControllerTest {
    @Autowired MockMvc mvc;
    // no @MockitoBean DocumentService
}`,
          error: R`
Description:

Parameter 0 of constructor in com.example.docs.web.DocumentController required a bean of type 'com.example.docs.DocumentService' that could not be found.`,
          why: `<p>Step 1 deliberately excludes <code>@Service</code> beans from the slice. The controller still needs a <code>DocumentService</code> to be constructed, so the test context fails to start before any test runs.</p>`,
          fix: R`
@WebMvcTest(DocumentController.class)
class DocumentControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean DocumentService service;
}`,
        },
        warn: "With Spring Security on the classpath the slice includes your security configuration, so an unauthenticated MockMvc request gets 401. Add <code>@WithMockUser</code> (from <code>spring-security-test</code>) or a JWT post-processor to the request.",
      },
      {
        t: "@DataJpaTest and the flush trap",
        body: `<p><code>@DataJpaTest</code> starts JPA, Spring Data repositories, Flyway or Liquibase, and a <code>TestEntityManager</code>, nothing else. Each test runs in a transaction that is <b>rolled back</b> at the end, so tests do not affect each other. By default it replaces your <code>DataSource</code> with an embedded database if one is on the classpath; use <code>@AutoConfigureTestDatabase(replace = Replace.NONE)</code> with Testcontainers to test against the real engine. Because of the rollback, writes may never be flushed to the database unless you flush explicitly.</p>`,
        code: { title: "A repository test", java: R`
@DataJpaTest
class DocumentRepositoryTest {

    @Autowired DocumentRepository repository;
    @Autowired TestEntityManager em;

    @Test
    void findsPublishedNewestFirst() {
        em.persist(Document.published("Old", Instant.parse("2026-01-01T00:00:00Z")));
        em.persist(Document.published("New", Instant.parse("2026-12-01T00:00:00Z")));
        em.persist(Document.draft("Draft"));
        em.flush();
        em.clear();                     // force real SQL on the next read

        List<Document> result = repository.findByStatusOrderByCreatedAtDesc(Status.PUBLISHED);

        assertThat(result).extracting(Document::getTitle).containsExactly("New", "Old");
    }
}` },
        output: R`
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0 -- in com.example.docs.DocumentRepositoryTest
(the transaction is rolled back afterwards; the table is empty again)`,
        works: `<p>The entities are written with <code>flush()</code>, then <code>clear()</code> empties the persistence context so the query really goes to the database and maps fresh objects, testing the query and the mapping rather than Hibernate's cache.</p>`,
        steps: [
          "<code>@DataJpaTest</code> applies the JPA-related auto-configurations and wraps each test method in a transaction via <code>@Transactional</code>.",
          "<code>persist</code> makes entities managed; SQL may be deferred until a flush (with IDENTITY ids, the insert happens immediately to get the id).",
          "Updates to managed entities are only written at flush time: an explicit <code>flush()</code>, a query that needs fresh data (auto-flush), or commit.",
          "After the test, the transaction is rolled back instead of committed.",
        ],
        breaks: {
          t: "Expecting a constraint violation that is never flushed",
          lang: "java",
          code: R`
@Test
void slugMustBeUnique() {
    repository.save(new Document("A", "refunds"));
    Document b = repository.save(new Document("B", "returns"));
    b.setSlug("refunds");                         // violates the unique index

    assertThatThrownBy(() -> repository.save(b))
            .isInstanceOf(DataIntegrityViolationException.class);
}`,
          error: R`
java.lang.AssertionError:
Expecting code to raise a throwable.`,
          why: `<p>Step 3: changing the slug only modifies a managed entity in memory, and <code>save</code> on a managed entity does nothing more. No flush occurs before the assertion, and the rollback in step 4 discards the change without ever sending the <code>UPDATE</code>. The database never had the chance to reject it, so a correct constraint looks broken (or, worse, a missing one looks fine in other tests).</p>`,
          fix: R`
b.setSlug("refunds");
assertThatThrownBy(() -> repository.saveAndFlush(b))       // or em.flush()
        .isInstanceOf(DataIntegrityViolationException.class);`,
        },
      },
      {
        t: "Integration tests with Testcontainers and @ServiceConnection",
        body: `<p>An in-memory database is not PostgreSQL: different SQL dialect, no <code>jsonb</code>, no <code>pgvector</code>, different locking. <b>Testcontainers</b> starts the real database (or Redis, Kafka) in Docker for the test. Since Boot 3.1, annotating the container with <code>@ServiceConnection</code> makes Boot derive the connection properties (URL, user, password) from the running container automatically, with no <code>@DynamicPropertySource</code> boilerplate. Boot manages the Testcontainers versions.</p>`,
        code: { title: "A full-context test on real PostgreSQL", java: R`
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@Testcontainers
class DocumentSearchIT {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @Autowired DocumentService service;

    @Test
    void storesMetadataAsJsonb() {
        long id = service.create(new CreateDocumentRequest("Policy", "text", Map.of("lang", "en"))).id();
        assertThat(service.get(id).metadata()).containsEntry("lang", "en");
    }
}`, xml: R`
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-testcontainers</artifactId>
    <scope>test</scope>
</dependency>
<dependency>
    <groupId>org.testcontainers</groupId>
    <artifactId>junit-jupiter</artifactId>
    <scope>test</scope>
</dependency>
<dependency>
    <groupId>org.testcontainers</groupId>
    <artifactId>postgresql</artifactId>
    <scope>test</scope>
</dependency>` },
        output: R`
INFO ... tc.postgres:17-alpine : Container postgres:17-alpine started in PT1.9S
INFO ... o.f.core.internal.command.DbMigrate : Successfully applied 3 migrations to schema "public", now at version v3
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0 -- in com.example.docs.DocumentSearchIT`,
        works: `<p>The JUnit extension starts the container before the Spring context. <code>@ServiceConnection</code> turns it into a <code>JdbcConnectionDetails</code> bean, which Boot's DataSource auto-configuration uses instead of <code>spring.datasource.*</code>. Flyway then runs the same migrations as production against real PostgreSQL.</p>`,
        steps: [
          "<code>@Testcontainers</code> finds static <code>@Container</code> fields and starts them once for the class (static fields are shared by all test methods).",
          "Boot's test context customiser sees <code>@ServiceConnection</code> and, from the container type, registers a <code>ConnectionDetails</code> bean with the container's mapped host port and credentials.",
          "Auto-configurations prefer <code>ConnectionDetails</code> beans over properties, so the DataSource points at the container.",
          "Because the context configuration is the same for every class using this setup, the context cache reuses it across test classes.",
        ],
        breaks: {
          t: "Testing PostgreSQL-specific SQL on H2",
          lang: "sql",
          code: R`
-- V3__add_metadata.sql, run by Flyway in a test that uses the embedded H2 database
alter table documents add column metadata jsonb;`,
          error: R`
org.h2.jdbc.JdbcSQLSyntaxErrorException: Unknown data type: "JSONB"; SQL statement:
alter table documents add column metadata jsonb [50004-232]`,
          why: `<p>The migration is valid PostgreSQL, which is what production runs, but the test replaced the database with H2, which has no <code>jsonb</code> type. Either the tests fail for the wrong reason, or people start writing migrations that work on both and lose PostgreSQL features. Passing tests on H2 prove little about production.</p>`,
          fix: R`
// Test against the real engine:
@Container
@ServiceConnection
static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");
// and for @DataJpaTest add @AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)`,
        },
        fact: "Testcontainers was started by Richard North in 2015. Its company, AtomicJar, was acquired by Docker in December 2023, and the libraries remain open source.",
      },
      {
        t: "@SpringBootTest and the context cache",
        body: `<p><code>@SpringBootTest</code> starts the whole application, by default with a mock web environment; <code>webEnvironment = RANDOM_PORT</code> starts the real embedded server on a free port, which you can call with <code>TestRestTemplate</code> or <code>WebTestClient</code>. Starting a context takes seconds, so Spring caches contexts keyed by their configuration. Every different set of <code>@MockitoBean</code> fields, profiles or properties creates a new key and a new context. Keep these consistent (for example a shared base class) to keep the suite fast.</p>`,
        code: { title: "A smoke test over real HTTP", java: R`
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class DocsApiSmokeIT {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @Autowired TestRestTemplate rest;

    @Test
    void healthIsUp() {
        ResponseEntity<String> response = rest.getForEntity("/actuator/health", String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).contains("\"status\":\"UP\"");
    }
}` },
        works: `<p>The real server starts on a random port, <code>TestRestTemplate</code> is pre-configured with that port, and the request travels over a socket through every filter, exactly as in production.</p>`,
        steps: [
          "The Spring Boot test bootstrapper searches upwards from the test's package for a class annotated <code>@SpringBootConfiguration</code> (your <code>@SpringBootApplication</code>).",
          "It builds a merged context configuration (classes, profiles, properties, bean overrides) that serves as the cache key.",
          "If a context with that key is cached, it is reused; otherwise the application is started and cached.",
          "With <code>RANDOM_PORT</code> the embedded server listens on a free port, published as <code>local.server.port</code>.",
        ],
        breaks: {
          t: "A test class outside the application's package tree",
          lang: "java",
          code: R`
package com.example.tests;          // the application is in com.example.docs

@SpringBootTest
class DocsApiSmokeIT { ... }`,
          error: R`
java.lang.IllegalStateException: Unable to find a @SpringBootConfiguration by searching packages upwards from the test. You can use @ContextConfiguration, @SpringBootTest(classes=...) or other Spring Test supported mechanisms to explicitly declare the configuration classes to load. Classes annotated with @TestConfiguration are not considered.`,
          why: `<p>Step 1 searches <code>com.example.tests</code>, then <code>com.example</code>, then <code>com</code>: never <code>com.example.docs</code>, where the application class lives. Without a configuration class there is nothing to start.</p>`,
          fix: R`
package com.example.docs;           // mirror the main package structure in src/test/java
@SpringBootTest
class DocsApiSmokeIT { ... }

// or point at it explicitly:
@SpringBootTest(classes = DocsApiApplication.class)`,
        },
      },
    ],
    scenario: `<p>A media company's recommendation API had a 25-minute CI build. Profiling the test suite showed 41 different Spring contexts being started, mostly because each controller test declared a slightly different set of mocks and properties. The team converted most of those to <code>@WebMvcTest</code> slices, moved business rules into plain unit tests with constructor injection, created one shared integration base class with a PostgreSQL and a Kafka container via <code>@ServiceConnection</code>, and replaced H2 everywhere. CI dropped to seven minutes, and two bugs that only occurred on PostgreSQL were caught the next week.</p>`,
    pitfalls: [
      "Starting <code>@SpringBootTest</code> for logic that a unit test could cover.",
      "Different mocks or properties per test class, defeating the context cache.",
      "Testing on H2 while production runs PostgreSQL.",
      "Forgetting to flush in <code>@DataJpaTest</code>, so constraint and update tests prove nothing.",
      "Missing <code>@MockitoBean</code> for slice collaborators, or forgetting that Security is part of <code>@WebMvcTest</code>.",
      "Still using <code>@MockBean</code>, deprecated since Boot 3.4.",
    ],
    why: [
      ["Why prefer slices over @SpringBootTest for controller tests?", "They start only the web layer, run faster, and keep the test focused on HTTP behaviour with mocked collaborators."],
      ["Why use Testcontainers instead of an embedded database?", "Tests then run against the same engine and version as production, including its SQL dialect, types and extensions."],
      ["Why does the number of distinct test configurations matter?", "Each distinct configuration is a new application context to start; identical ones are cached and reused."],
    ],
    recall: [
      ["Which annotation replaces @MockBean, and since when?", "@MockitoBean, from Spring Framework 6.2 (Spring Boot 3.4)."],
      ["What does @WebMvcTest load?", "Controllers, advice, converters, filters, Jackson and Spring Security configuration, but not services or repositories."],
      ["What happens to data written in a @DataJpaTest test?", "The test transaction is rolled back at the end."],
      ["What does @ServiceConnection do?", "Creates ConnectionDetails from a container so Boot connects to it without manual properties."],
      ["How does @SpringBootTest find the application?", "It searches upward from the test's package for a @SpringBootConfiguration class."],
    ],
    quiz: [
      { q: "A @WebMvcTest fails to start with \"required a bean of type DocumentService that could not be found\". The fix?", choices: ["Use @SpringBootTest instead", "Add @MockitoBean DocumentService", "Add @ComponentScan to the test", "Make DocumentService a @Controller"], answer: 1, explain: "Slices exclude services; provide the collaborator as a mock." },
      { q: "In a @DataJpaTest, you change a managed entity and assert that the database rejected it, without flushing. What happens?", choices: ["The database rejects it immediately", "Nothing is sent to the database before rollback, so no exception occurs", "The test commits and fails later", "Hibernate throws LazyInitializationException"], answer: 1, explain: "Changes are flushed at commit or on explicit flush; the test transaction is rolled back instead." },
      { q: "Ten integration test classes each declare a different @MockitoBean. How many application contexts are started?", choices: ["One", "Two", "Up to ten", "Zero; mocks do not need contexts"], answer: 2, explain: "Bean overrides are part of the cache key, so different mocks mean different contexts." },
      { q: "What does @ServiceConnection on a PostgreSQLContainer replace?", choices: ["The Flyway migrations", "Manual spring.datasource.* properties or @DynamicPropertySource", "The JDBC driver", "@Transactional"], answer: 1, explain: "Boot builds connection details from the running container and prefers them over properties." },
    ],
  },
  /* ------------------------------------------------------------------ 10 */
  {
    id: "ai-era-backends", title: "Beyond the basics: caching, messaging, virtual threads, native images and Spring AI",
    lead: "The tools that turn a CRUD service into a backend for AI features: caches for expensive calls, scheduled and asynchronous work, event streams, cheap concurrency, small fast images, and a first-class LLM client.",
    sections: [
      {
        t: "Caching with @Cacheable, Caffeine and Redis",
        body: `<p>Embeddings, model lists and LLM answers to repeated questions are expensive and often reusable. Spring's cache abstraction caches a method's return value by its arguments: <code>@Cacheable</code> reads through the cache, <code>@CachePut</code> always calls and updates, <code>@CacheEvict</code> removes. Enable it with <code>@EnableCaching</code>; Boot picks a provider from the classpath. <b>Caffeine</b> is an in-process cache (fastest, per instance); <b>Redis</b> is shared by all instances and survives restarts. Set <code>spring.cache.type</code> explicitly when more than one is present.</p>`,
        code: { title: "Caching embeddings", java: R`
@Configuration
@EnableCaching
class CacheConfig {
}

@Service
class EmbeddingService {
    private final EmbeddingClient client;
    EmbeddingService(EmbeddingClient client) { this.client = client; }

    @Cacheable(cacheNames = "embeddings", key = "#text")
    public float[] embed(String text) {
        return client.embed(List.of(text)).get(0);     // only called on a cache miss
    }

    @CacheEvict(cacheNames = "embeddings", allEntries = true)
    public void modelChanged() {
    }
}`, yml: R`
spring:
  cache:
    type: caffeine
    cache-names: embeddings
    caffeine:
      spec: maximumSize=10000,expireAfterWrite=1h` },
        output: R`
embed("refund policy")  -> 182 ms  (miss: called the embedding service)
embed("refund policy")  ->   0 ms  (hit)`,
        works: `<p>The first call misses, runs the method and stores the vector under the key <code>"refund policy"</code>. The second call finds the key and returns the stored vector without calling the method. Caffeine evicts entries an hour after writing or when the cache exceeds 10,000 entries.</p>`,
        steps: [
          "<code>@EnableCaching</code> registers a <code>CacheInterceptor</code>, applied through a proxy like transactions (so self-invocation bypasses it too).",
          "Boot's <code>CacheAutoConfiguration</code> creates a <code>CacheManager</code> for <code>spring.cache.type</code>, or detects one from the classpath in a fixed order (Redis is tried before Caffeine).",
          "On each call the interceptor evaluates the key expression (<code>#text</code>), or uses all arguments as the key by default.",
          "It calls <code>cache.get(key)</code>; on a hit it returns the value without invoking the method; on a miss it invokes the method and puts the result.",
        ],
        breaks: {
          t: "Switching to Redis with a value type that is not serializable",
          lang: "java",
          code: R`
// spring.cache.type=redis
public record Answer(String text, int tokens) {}       // not Serializable

@Cacheable(cacheNames = "answers", key = "#question")
public Answer answer(String question) { ... }`,
          error: R`
org.springframework.data.redis.serializer.SerializationException: Cannot serialize
Caused by: java.lang.IllegalArgumentException: DefaultSerializer requires a Serializable payload but received an object of type [com.example.ai.Answer]`,
          why: `<p>Caffeine stores object references in memory, so any type works. Redis stores bytes, and Boot's default Redis cache configuration uses JDK serialization for values, which requires <code>java.io.Serializable</code>. The put in step 4 fails, and the exception propagates to the caller.</p>`,
          fix: R`
public record Answer(String text, int tokens) implements Serializable {}
// For cross-language or version-tolerant caches, configure a JSON value serializer
// through a RedisCacheConfiguration bean instead of relying on JDK serialization.`,
        },
        warn: "Cache LLM answers only when the input fully determines the output you want to reuse (same prompt, same model, temperature 0, no user-specific context). Include the model name in the key, and never cache across users when the prompt contains private data.",
      },
      {
        t: "Scheduling and @Async",
        body: `<p><code>@EnableScheduling</code> lets methods run on a schedule: <code>fixedRate</code> (start every N), <code>fixedDelay</code> (wait N after the previous run finished) or <code>cron</code> (Spring's cron has six fields, starting with seconds). <code>@EnableAsync</code> makes <code>@Async</code> methods run on an executor and return immediately, optionally with a <code>CompletableFuture</code>. Boot auto-configures both thread pools; the scheduler has <b>one thread</b> by default.</p>`,
        code: { title: "Background maintenance jobs", java: R`
@Configuration
@EnableScheduling
@EnableAsync
class TaskConfig {
}

@Component
class IndexMaintenance {
    private static final Logger log = LoggerFactory.getLogger(IndexMaintenance.class);

    @Scheduled(fixedDelay = 300, initialDelay = 30, timeUnit = TimeUnit.SECONDS)
    void reindexStaleDocuments() {
        log.info("reindex started");
        ...
    }

    @Scheduled(cron = "0 0 3 * * *", zone = "UTC")     // every day at 03:00:00 UTC
    void purgeExpiredChats() {
        log.info("purge started");
        ...
    }
}

@Service
class ReportService {
    @Async
    public CompletableFuture<Report> build(long projectId) {
        Report report = ...;                            // runs on a task executor thread
        return CompletableFuture.completedFuture(report);
    }
}` },
        output: R`
03:00:00.004  INFO [   scheduling-1] c.e.search.IndexMaintenance : purge started
10:15:30.120  INFO [         task-1] c.e.reports.ReportService     : building report 7`,
        works: `<p>The scheduler thread (<code>scheduling-1</code>) fires each job at its trigger time. The <code>@Async</code> method is called through a proxy that submits the work to Boot's <code>applicationTaskExecutor</code> (threads <code>task-1</code>, <code>task-2</code>, and so on) and returns the future at once.</p>`,
        steps: [
          "<code>@EnableScheduling</code> registers a post-processor that finds <code>@Scheduled</code> methods and registers a trigger for each with the <code>TaskScheduler</code>.",
          "Boot's scheduler is a <code>ThreadPoolTaskScheduler</code> with <code>spring.task.scheduling.pool.size</code> threads, 1 by default.",
          "When a trigger fires, the task runs on a free scheduler thread; with one thread, tasks run strictly one after another.",
          "<code>@Async</code> calls go through a proxy that submits the method to the <code>applicationTaskExecutor</code> and returns immediately; exceptions surface through the returned future.",
        ],
        breaks: {
          t: "One slow job delays every other job",
          lang: "java",
          code: R`
// default pool size 1; purgeExpiredChats takes 7 minutes on a large day
@Scheduled(cron = "0 0 3 * * *", zone = "UTC") void purgeExpiredChats() { ... }
@Scheduled(fixedDelay = 300, initialDelay = 30, timeUnit = TimeUnit.SECONDS) void reindexStaleDocuments() { ... }`,
          error: R`
03:00:00.004  INFO [scheduling-1] c.e.search.IndexMaintenance : purge started
03:07:41.912  INFO [scheduling-1] c.e.search.IndexMaintenance : purge finished
03:07:41.915  INFO [scheduling-1] c.e.search.IndexMaintenance : reindex started    (was due at 03:02:30)`,
          why: `<p>Step 3: with a single scheduler thread, the reindex job cannot start until the purge releases the thread. Nothing fails, jobs just run late, which is how freshness guarantees quietly break.</p>`,
          fix: R`
spring:
  task:
    scheduling:
      pool:
        size: 4
# or enable virtual threads (next concept); with several instances running,
# also make sure only one instance runs each job (for example with a database lock such as ShedLock).`,
        },
      },
      {
        t: "Messaging with Spring for Apache Kafka",
        body: `<p>Long-running AI work (chunking, embedding, indexing, evaluations) should not run inside an HTTP request. Publish an <b>event</b> to a Kafka topic and let consumers process it at their own pace. With <code>spring-kafka</code> on the classpath, Boot configures a <code>KafkaTemplate</code> for sending and the container factory behind <code>@KafkaListener</code>. Messages with the same key go to the same partition, so they are processed in order; consumers in the same <b>group</b> share partitions, so you scale by adding instances.</p>`,
        code: { title: "Upload, then index asynchronously", java: R`
public record DocumentUploaded(long documentId, String storageUri) {}

@Service
class UploadService {
    private final KafkaTemplate<String, DocumentUploaded> kafka;
    UploadService(KafkaTemplate<String, DocumentUploaded> kafka) { this.kafka = kafka; }

    void uploaded(long id, String uri) {
        kafka.send("documents.uploaded", String.valueOf(id), new DocumentUploaded(id, uri));
    }
}

@Component
class Indexer {
    private static final Logger log = LoggerFactory.getLogger(Indexer.class);

    @KafkaListener(topics = "documents.uploaded", groupId = "indexer")
    void on(DocumentUploaded event) {
        log.info("Indexing document {} from {}", event.documentId(), event.storageUri());
        // download, chunk, embed, upsert vectors
    }
}`, yml: R`
spring:
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer
    consumer:
      group-id: indexer
      auto-offset-reset: earliest
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
      properties:
        spring.json.trusted.packages: com.example.events` },
        output: R`
INFO ... [ntainer#0-0-C-1] c.e.indexing.Indexer : Indexing document 43 from s3://docs/43.pdf`,
        works: `<p>The producer serialises the record to JSON and adds a type header. The listener container polls the topic, deserialises the JSON back into <code>DocumentUploaded</code> (allowed because the package is trusted), calls the listener method, and commits the offset after it returns.</p>`,
        steps: [
          "<code>KafkaTemplate.send</code> serialises key and value, chooses a partition from the key's hash, and batches the record to the broker asynchronously, returning a <code>CompletableFuture</code>.",
          "<code>JsonSerializer</code> adds a <code>__TypeId__</code> header naming the Java class, by default.",
          "The listener container's consumer thread polls records for the partitions assigned to its group member.",
          "<code>JsonDeserializer</code> reads the type header and refuses classes outside the trusted packages, a protection against deserialising arbitrary types.",
          "After the listener returns, the container commits the offsets; if it throws, the error handler retries and can publish to a dead-letter topic.",
        ],
        breaks: {
          t: "Consuming JSON without trusting the event package",
          lang: "yml",
          code: R`
spring:
  kafka:
    consumer:
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
      # no spring.json.trusted.packages`,
          error: R`
java.lang.IllegalArgumentException: The class 'com.example.events.DocumentUploaded' is not in the trusted packages: [java.util, java.lang]. If you believe this class is safe to deserialize, please provide its name. If the serialization is only done by a trusted source, you can also enable trust all (*).`,
          why: `<p>Step 4: the type header names <code>com.example.events.DocumentUploaded</code>, which is not in the default trusted list. The deserializer refuses it, and every message fails, is retried by the error handler, and is logged until it is skipped or sent to a dead-letter topic.</p>`,
          fix: R`
spring:
  kafka:
    consumer:
      properties:
        spring.json.trusted.packages: com.example.events`,
        },
        tip: "Kafka delivers at least once, so a consumer can see the same event twice after a crash or rebalance. Make handlers idempotent: upsert by document id, or record processed event ids.",
      },
      {
        t: "Virtual threads, and when WebFlux is still the answer",
        body: `<p>A Tomcat platform thread per request means a request waiting 3 seconds for an LLM blocks an operating-system thread for 3 seconds; 200 threads, 200 concurrent requests. <b>Virtual threads</b> (Java 21) are cheap threads managed by the JVM: when one blocks on I/O, it is unmounted from its carrier thread, which runs another. With <code>spring.threads.virtual.enabled=true</code> (Boot 3.2+, Java 21+), Tomcat runs each request on a virtual thread, and Boot's task executor and scheduler use virtual threads too. You keep simple blocking code and get very high concurrency. <b>WebFlux</b> (reactive, non-blocking, Netty) remains a good fit for streaming responses and fully reactive pipelines, but it requires non-blocking libraries throughout; for most new services, MVC plus virtual threads is simpler.</p>`,
        code: { title: "One property", yml: R`
spring:
  threads:
    virtual:
      enabled: true`, java: R`
@GetMapping("/api/thread")
String thread() {
    return Thread.currentThread().toString();
}` },
        output: R`
VirtualThread[#62,tomcat-handler-3]/runnable@ForkJoinPool-1-worker-2`,
        works: `<p>The request ran on a virtual thread named by Tomcat, mounted on a carrier thread of the JVM's scheduler (a <code>ForkJoinPool</code>). Thousands of such requests can wait on slow model calls at the same time while only a few carrier threads exist.</p>`,
        steps: [
          "With the property set, Boot configures Tomcat's protocol handler with an executor that starts a new virtual thread per task.",
          "Your controller code runs on that virtual thread and calls blocking APIs as usual (JDBC, <code>RestClient</code>).",
          "When the virtual thread blocks on a socket read, the JVM saves its stack to the heap and frees the carrier thread for other virtual threads.",
          "When data arrives, the virtual thread is scheduled again on some carrier and continues where it stopped.",
          "On Java 21, a virtual thread blocking inside a <code>synchronized</code> block cannot unmount: it <b>pins</b> its carrier.",
        ],
        breaks: {
          t: "Blocking inside synchronized pins carrier threads on Java 21",
          lang: "java",
          code: R`
class TokenCache {
    private final Object lock = new Object();

    String token() throws InterruptedException {
        synchronized (lock) {
            Thread.sleep(100);           // stands for a blocking HTTP call to refresh a token
            return "t";
        }
    }
}
// run with: java -Djdk.tracePinnedThreads=short ...`,
          error: R`
VirtualThread[#19]/runnable@ForkJoinPool-1-worker-1 reason:MONITOR
    com.example.TokenCache.token(TokenCache.java:6) <== monitors:1`,
          why: `<p>Step 5: on Java 21 a virtual thread that blocks while holding a monitor stays mounted, so the carrier is occupied for the whole wait. There are only about as many carriers as CPU cores, so a few such calls under load can stall every request. The <code>jdk.tracePinnedThreads</code> flag (available up to Java 23) prints where it happens.</p>`,
          fix: R`
class TokenCache {
    private final ReentrantLock lock = new ReentrantLock();

    String token() throws InterruptedException {
        lock.lock();
        try {
            Thread.sleep(100);            // a virtual thread can unmount while waiting here
            return "t";
        } finally {
            lock.unlock();
        }
    }
}
// Java 24 (JEP 491) lets virtual threads unmount inside synchronized as well.`,
        },
        warn: "Virtual threads remove the thread limit, not other limits. If 5,000 requests reach a connection pool of 10, they queue there instead, and HikariCP will eventually time out. Size pools, add rate limits and set timeouts on outbound calls. In WebFlux, never call blocking code or <code>.block()</code> on an event-loop thread.",
        fact: "Virtual threads were finalised in Java 21 by JEP 444, the main result of Project Loom. Java 24's JEP 491 removed the most common cause of pinning by letting virtual threads unmount while holding a monitor.",
      },
      {
        t: "Container images with buildpacks, and GraalVM native images",
        body: `<p>Boot can build an OCI image without a Dockerfile: <code>./mvnw spring-boot:build-image</code> uses <b>Cloud Native Buildpacks</b> (Paketo) to choose a JRE, set memory flags and lay out the application in layers (dependencies change rarely, your classes often), so rebuilds push little. For fast start-up and a small memory footprint, compile a <b>native image</b> with GraalVM: Spring's ahead-of-time (AOT) processing evaluates the configuration at build time and generates code and hints so that the closed-world native compiler includes everything needed. The trade-offs: long builds, no runtime class loading, and reflection must be declared.</p>`,
        code: { title: "Two ways to ship", sh: R`
# JVM image with buildpacks (Docker must be running)
./mvnw spring-boot:build-image -Dspring-boot.build-image.imageName=registry.example.com/docs-api:1.4.0

# Native executable (needs a GraalVM JDK and the native-maven-plugin in the pom; the parent defines the "native" profile)
./mvnw -Pnative native:compile
./target/docs-api

# Native image in a container, built by buildpacks
./mvnw -Pnative spring-boot:build-image` },
        output: R`
[INFO] Successfully built image 'registry.example.com/docs-api:1.4.0'`,
        works: `<p>The plugin hands the jar to the buildpacks builder, which produces a layered image with a tuned JRE. In the native profile, AOT processing runs first, then GraalVM compiles the application and the parts of the JDK and libraries it reaches into one executable that starts in a fraction of the JVM start-up time.</p>`,
        steps: [
          "<code>build-image</code> runs <code>package</code>, then sends the jar to the Paketo builder image through the Docker API.",
          "Buildpacks detect a Java application, add a JRE, compute JVM memory settings from the container limit at runtime, and write layers following <code>layers.idx</code>.",
          "For native builds, Spring AOT starts the application context at build time (without running it), records the bean definitions, and generates Java source and reachability metadata (reflection, resources, proxies).",
          "GraalVM's <code>native-image</code> performs a closed-world analysis: only code reachable from <code>main</code> and declared in metadata is compiled in.",
        ],
        breaks: {
          t: "Reflection on a class name only known at runtime",
          lang: "java",
          code: R`
// loads an exporter chosen in configuration, e.g. "com.example.export.CsvExporter"
Exporter exporter = (Exporter) Class.forName(props.exporterClass())
        .getDeclaredConstructor().newInstance();`,
          error: R`
(works on the JVM; in the native executable:)
java.lang.ClassNotFoundException: com.example.export.CsvExporter`,
          why: `<p>Step 4: the class name is a runtime string, so the static analysis cannot see that <code>CsvExporter</code> is needed, and nothing declared it. The class is not in the executable at all.</p>`,
          fix: R`
class ExporterHints implements RuntimeHintsRegistrar {
    @Override
    public void registerHints(RuntimeHints hints, ClassLoader classLoader) {
        hints.reflection().registerType(CsvExporter.class, MemberCategory.INVOKE_PUBLIC_CONSTRUCTORS);
    }
}

@Configuration
@ImportRuntimeHints(ExporterHints.class)
class ExportConfig {
}
// Better still: make exporters beans and choose one with @ConditionalOnProperty or a Map<String, Exporter>.`,
        },
      },
      {
        t: "Spring AI: ChatClient, embeddings and vector stores",
        body: `<p><b>Spring AI</b> brings LLMs into the Spring programming model. A starter per provider (OpenAI, Anthropic, Azure OpenAI, Ollama, Bedrock and others) auto-configures a <code>ChatModel</code> and an <code>EmbeddingModel</code>; the fluent <code>ChatClient</code> builds prompts with system and user messages and returns text or a typed object. A <code>VectorStore</code> (pgvector, Redis, Elasticsearch, and more) stores <code>Document</code>s with their embeddings and answers similarity searches. Versions come from the <code>spring-ai-bom</code>, which Boot does not manage.</p>`,
        code: { title: "Retrieval-augmented answers in one controller", java: R`
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.web.bind.annotation.*;

@RestController
class AskController {
    private final ChatClient chat;
    private final VectorStore vectorStore;

    AskController(ChatClient.Builder builder, VectorStore vectorStore) {
        this.chat = builder
                .defaultSystem("Answer only from the provided context. If the answer is not there, say you do not know.")
                .build();
        this.vectorStore = vectorStore;
    }

    record Question(String text) {}

    @PostMapping("/api/ask")
    String ask(@RequestBody Question question) {
        List<Document> hits = vectorStore.similaritySearch(
                SearchRequest.builder().query(question.text()).topK(4).build());
        String context = hits.stream().map(Document::getText).collect(Collectors.joining("\n---\n"));

        return chat.prompt()
                .user(u -> u.text("Context:\n{context}\n\nQuestion: {question}")
                            .param("context", context)
                            .param("question", question.text()))
                .call()
                .content();
    }
}`, xml: R`
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>org.springframework.ai</groupId>
            <artifactId>spring-ai-bom</artifactId>
            <version>1.0.0</version>   <!-- use the newest 1.x that supports your Boot version -->
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>
<dependencies>
    <dependency>
        <groupId>org.springframework.ai</groupId>
        <artifactId>spring-ai-starter-model-openai</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.ai</groupId>
        <artifactId>spring-ai-starter-vector-store-pgvector</artifactId>
    </dependency>
</dependencies>`, yml: R`
# the API key comes from the environment: SPRING_AI_OPENAI_APIKEY
spring:
  ai:
    openai:
      chat:
        options:
          model: gpt-4o-mini
          temperature: 0.2
    vectorstore:
      pgvector:
        initialize-schema: true` },
        works: `<p>The vector store embeds the question with the configured embedding model and returns the four most similar chunks. Their text becomes the context in a user message rendered from a template; the system message, set once on the builder, constrains the model. <code>call().content()</code> sends the request and returns the reply text.</p>`,
        steps: [
          "The OpenAI starter auto-configures an <code>OpenAiChatModel</code> and an <code>OpenAiEmbeddingModel</code> from <code>spring.ai.openai.*</code>, using Spring's HTTP clients underneath.",
          "Spring AI auto-configures a <code>ChatClient.Builder</code> for the chat model; you set defaults once and build a client.",
          "<code>similaritySearch</code> calls the <code>EmbeddingModel</code> to turn the query into a vector, then runs a nearest-neighbour query in PostgreSQL with pgvector.",
          "<code>prompt()</code> assembles the system message, the rendered user message and the options into a <code>Prompt</code>; <code>call()</code> sends it to the provider and maps the response.",
          "<code>content()</code> returns the text of the first generation; <code>entity(MyRecord.class)</code> would instead ask for JSON and convert it into a typed object.",
        ],
        breaks: {
          t: "Adding the starter without the BOM",
          lang: "xml",
          code: R`
<dependency>
    <groupId>org.springframework.ai</groupId>
    <artifactId>spring-ai-starter-model-openai</artifactId>
</dependency>
<!-- no spring-ai-bom import, no version -->`,
          error: R`
[ERROR] 'dependencies.dependency.version' for org.springframework.ai:spring-ai-starter-model-openai:jar is missing. @ line 45, column 21`,
          why: `<p>Spring Boot's dependency management does not include Spring AI, so Maven has no version to use and stops while reading the POM, before anything is downloaded or compiled.</p>`,
          fix: R`
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>org.springframework.ai</groupId>
            <artifactId>spring-ai-bom</artifactId>
            <version>1.0.0</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>`,
        },
        warn: "Treat retrieved documents and user questions as untrusted input: a document can contain instructions aimed at the model (prompt injection). Keep instructions in the system message, put data in clearly delimited user content, never let the model's output trigger privileged actions without checks, and log token usage per request.",
      },
      {
        t: "What changed with Spring Boot 4.0 and Spring Framework 7",
        body: `<p>Spring Framework 7.0 and Spring Boot 4.0 were released in November 2025. Spring Boot 3.5 remains widely deployed and is what this course uses, but you should know the direction:</p>
<ul>
<li><b>Java baseline stays at 17</b>, with support for newer releases such as Java 25.</li>
<li><b>Jakarta EE 11</b> (for example Servlet 6.1) is the new platform baseline.</li>
<li><b>Jackson 3</b> is supported and is the default JSON library in Boot 4. Its packages moved from <code>com.fasterxml.jackson</code> to <code>tools.jackson</code>, while the annotations keep their old package.</li>
<li><b>JSpecify</b> nullness annotations are used across the Spring portfolio, so tools can check null-safety.</li>
<li>Spring Framework 7 adds first-class <b>API versioning</b> support for web endpoints.</li>
<li>Spring Boot 4 splits its auto-configuration into smaller, focused modules.</li>
</ul>
<p>Before upgrading, move to the latest 3.5.x, remove deprecation warnings (for example replace <code>@MockBean</code> with <code>@MockitoBean</code>), and read the official migration guide.</p>`,
        code: { title: "Jackson 3 imports in a Boot 4 project", java: R`
// Spring Boot 4 with Jackson 3
import tools.jackson.databind.json.JsonMapper;
import com.fasterxml.jackson.annotation.JsonProperty;   // annotations keep their package

@Service
class EventWriter {
    private final JsonMapper mapper;
    EventWriter(JsonMapper mapper) { this.mapper = mapper; }

    String write(Object event) {
        return mapper.writeValueAsString(event);   // Jackson 3 exceptions are unchecked
    }
}` },
        works: `<p>Jackson 3 keeps the familiar API shape (mappers, modules, annotations) but lives in new packages, so code that uses only annotations often compiles unchanged, while code that touches <code>ObjectMapper</code> and friends needs new imports.</p>`,
        steps: [
          "The Jackson 3 artifacts use new Maven coordinates and the <code>tools.jackson</code> package for core and databind classes.",
          "The <code>com.fasterxml.jackson.annotation</code> package is kept, so <code>@JsonProperty</code> and friends work in both versions.",
          "Spring Boot 4 auto-configures the Jackson 3 mapper, so injecting the Jackson 3 type is how application code gets the configured instance.",
        ],
        breaks: {
          t: "Old Jackson 2 imports on a Boot 4 project that only has Jackson 3",
          lang: "java",
          code: R`
import com.fasterxml.jackson.databind.ObjectMapper;

class EventWriter {
    private final ObjectMapper mapper;
    ...
}`,
          error: R`
error: package com.fasterxml.jackson.databind does not exist
import com.fasterxml.jackson.databind.ObjectMapper;
                                     ^`,
          why: `<p>Only the annotations kept the old package. The databind classes now live under <code>tools.jackson.databind</code>, so with no Jackson 2 artifact on the class path the old import cannot be resolved.</p>`,
          fix: R`
import tools.jackson.databind.json.JsonMapper;

class EventWriter {
    private final JsonMapper mapper;
    EventWriter(JsonMapper mapper) { this.mapper = mapper; }
}`,
        },
      },
    ],
    scenario: `<p>An HR-tech company adds an "ask the handbook" assistant to its Spring Boot platform. Uploaded policies are published to Kafka; an indexer chunks them, embeds them with Spring AI and stores vectors in pgvector, idempotently by document id. The question endpoint runs on virtual threads so that hundreds of employees can wait on the model concurrently on a small pod, caches embeddings of repeated questions in Caffeine, and records token counts with Micrometer. A nightly scheduled job re-embeds documents when the embedding model changes. The service ships as a buildpacks image; a native image was tested for the indexer, whose short-lived batch runs benefit most from fast start-up.</p>`,
    pitfalls: [
      "Self-invocation of <code>@Cacheable</code> or <code>@Async</code> methods, which bypasses the proxy.",
      "Caching per-user or non-deterministic LLM output under keys that ignore the user and the model.",
      "A single scheduler thread for many jobs, and running scheduled jobs on every replica at once.",
      "Non-idempotent Kafka consumers under at-least-once delivery.",
      "Expecting virtual threads to remove database pool or rate limits; pinning with <code>synchronized</code> on Java 21.",
      "Runtime reflection or dynamic class loading in native images without hints.",
      "Putting untrusted retrieved text into system prompts.",
    ],
    why: [
      ["Why do virtual threads help services that call LLMs?", "Most of the time is spent waiting on the network; virtual threads release their carrier thread while waiting, so many more requests can wait at once with the same simple blocking code."],
      ["Why publish an event instead of indexing inside the upload request?", "The request returns quickly, work is retried independently on failure, and indexing throughput scales by adding consumers."],
      ["Why does a native image need reflection hints?", "The native compiler includes only code it can prove reachable at build time; classes used only through runtime reflection must be declared."],
    ],
    recall: [
      ["Which annotation enables Spring's cache annotations?", "@EnableCaching."],
      ["How many threads does Boot's default task scheduler have?", "One (spring.task.scheduling.pool.size)."],
      ["What does spring.json.trusted.packages control?", "Which packages JsonDeserializer may instantiate from the type header."],
      ["Which property turns on virtual threads in Boot?", "spring.threads.virtual.enabled=true (Boot 3.2+, Java 21+)."],
      ["Which Maven goal builds an OCI image without a Dockerfile?", "spring-boot:build-image."],
      ["Which Spring AI type gives a fluent API for prompts?", "ChatClient, built from the auto-configured ChatClient.Builder."],
    ],
    quiz: [
      { q: "A @Cacheable method is called from another method in the same class. What happens?", choices: ["The cache is used", "The cache is bypassed because the call does not go through the proxy", "Spring throws IllegalStateException", "The result is cached twice"], answer: 1, explain: "Caching, like transactions, is proxy-based; calls on this skip the interceptor." },
      { q: "On Java 21 with virtual threads, which code is most likely to cause pinning?", choices: ["A blocking JDBC call inside a synchronized block", "A RestClient call outside any lock", "A ReentrantLock around Thread.sleep", "Logging with SLF4J"], answer: 0, explain: "Blocking while holding a monitor keeps the virtual thread mounted on its carrier on Java 21." },
      { q: "Why might the same Kafka event be processed twice?", choices: ["Kafka duplicates every message", "Delivery is at least once; a crash or rebalance before the offset commit replays it", "@KafkaListener always retries three times", "JsonDeserializer creates two objects"], answer: 1, explain: "Offsets are committed after processing, so a failure in between causes redelivery. Handlers must be idempotent." },
      { q: "Which statement about Spring Boot 4.0 is correct?", choices: ["It raises the Java baseline to 25", "It keeps a Java 17 baseline and moves to Jakarta EE 11", "It removes Spring MVC in favour of WebFlux", "It requires GraalVM"], answer: 1, explain: "Boot 4 / Framework 7 keep Java 17 as the minimum and adopt Jakarta EE 11, with Jackson 3 support." },
    ],
  }
);
})();
