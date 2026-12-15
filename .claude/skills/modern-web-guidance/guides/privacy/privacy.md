# Web Privacy Guidelines for Developers

Treat privacy as architecture, not just legal compliance. As the web moves from passive tracking to explicit user-consented interaction, privacy-preserving apps are critical for trust and security.

This document gives principles and actionable guidelines with code examples.

## High-Level Overview

Use these themes to guide privacy in web development:

1.  **Automation Asymmetry & Privacy Labor**: Do not offload privacy protection to users (privacy labor). Avoid complex consent dialogs (automation asymmetry): users have limited time/attention, and offloaded choices often fail and cause fatigue. Systems should protect privacy by default.
2.  **Data Minimization**: "If you don't have the data, you can't lose it." Collect only the bare minimum for the immediate task. Less storage reduces breach risk and builds trust.
3.  **Purpose Limitation**: Do not reuse data for another purpose without fresh consent. Repurposing data without explicit agreement violates user trust.
4.  **Transparency by Default**: Be clear about why you collect data, where it goes, and retention time. Transparency builds trust and can be a selling point.
5.  **Trustworthy Agency**: Treat the app as a user-best-interest agent, protecting users from intrusive behaviors and unnecessary data exposure. Act as their fiduciary, not a servant of third-party interests.

## Detailed Guidelines

### 1. Data Minimization and Purpose Limitation

Collecting less data and limiting its use is the most effective privacy protection.

#### DOs:
*   **DO** collect data at the lowest necessary granularity. To learn an age bracket (e.g., 18-34), ask for the bracket, not exact birth date.
*   **DO** provide guest e-commerce checkout to avoid forced accounts, reducing data collection and cart abandonment.
*   **DO** delete data as soon as its collection purpose is fulfilled.
*   **DO** use "fuzzing" or add noise (Differential Privacy) for aggregate statistics.

#### DON'Ts:
*   **DON'T** collect data speculatively "just in case" it is useful later.
*   **DON'T** reuse data collected for one purpose (e.g., security verification) for another (e.g., marketing) without explicit consent.

#### Code Examples:

**Fuzzing Data Collection (HTML/JS)**
Instead of asking for exact age:
```html
<label for="age-bracket">Age Bracket:</label>
<select id="age-bracket" name="age-bracket">
  <option value="18-34">18-34</option>
  <option value="35-49">35-49</option>
  <option value="50+">50+</option>
</select>
```

### 2. Transparency and Trust

Build trust by being open about data practices and giving users easy control.

#### DOs:
*   **DO** give inline explanations for data requests. Place them next to the input field.
*   **DO** give a clear reason and context *before* requesting powerful permissions (e.g., camera, location).
*   **DO** consider the **Page Embedded Permission Control (PEPC)** `<permission>` element, if supported, for declarative, user-initiated requests that mediate data.
*   **DO** use `Clear-Site-Data` on logout so no lingering browser data remains.
*   **DO** make opt-out or account deletion as easy as sign-up.

#### DON'Ts:
*   **DON'T** bury data collection explanations in long, complex privacy policies.
*   **DON'T** use deceptive patterns (dark patterns) to trick users into consent.

#### Code Examples:

**Inline Transparency (HTML)**
```html
<div>
  <label for="phone">Phone Number (Optional)</label>
  <input id="phone" type="tel" name="phone">
  <a href="#phone-help">Why do we ask for this?</a>
  <aside id="phone-help">
    We only use your phone number to send two-factor authentication codes for account security.
  </aside>
</div>
```

**Clear-Site-Data on Logout (HTTP Response)**
```http
HTTP/1.1 200 OK
Clear-Site-Data: "*"
```
*Note: For cache clearing, avoid sending this on the main navigation page; it can block UI rendering on slow devices. Trigger via a subresource.*

**Page Embedded Permission Control (HTML)**
```html
<!-- Declarative permission element with fallback -->
<permission type="geolocation" onpromptdismiss="updateMap()">
  <!-- Fallback for unsupported browsers -->
  <button onclick="navigator.geolocation.getCurrentPosition(updateMap)">
    Use my location
  </button>
</permission>
```

### 3. Security and Data Handling for Privacy

Privacy relies on secure coding. Vulnerabilities or insecure storage directly cause privacy violations.

#### DOs:
*   **DO** scrub Personally Identifiable Information (PII) from logs; auto-mask emails, tokens, IDs.
*   **DO** use `HttpOnly` on cookies storing session identifiers so other scripts cannot access them.
*   **DO** rate-limit sensitive endpoints (e.g., user search or profile views) to prevent bulk scraping.
*   **DO** use **CHIPS (Cookies Having Independent Partitioned State)**: append `Partitioned` for 1:1 embeds not sharing state across top-level sites.

#### DON'Ts:
*   **DON'T** store sensitive tokens or PII in `localStorage`; any embedded script can access it.
*   **DON'T** rely on unpartitioned `SameSite=None` cookies.

#### Code Examples:

**Secure Session Cookie (HTTP)**
```http
Set-Cookie: session_id=xyz123; Secure; HttpOnly; SameSite=Lax
```

**CHIPS Cookie (HTTP)**
```http
Set-Cookie: theme_pref=dark; SameSite=None; Secure; Path=/; Partitioned; HttpOnly
```

### 4. Third-Party Audits and Mitigations

Third-party scripts/resources commonly leak privacy; you are responsible for included third parties.

#### DOs:
*   **DO** regularly audit network requests with DevTools or HAR files to identify third-party data collection.
*   **DO** use the **Façade Pattern** for heavy embeds (e.g., YouTube, TikTok): show a static thumbnail, loading the interactive iframe only after a click.
*   **DO** use privacy-preserving embed options when available (e.g., `youtube-nocookie.com`).
*   **DO** replace heavy social sharing SDKs with simple static HTML links that do not track users.
*   **DO** use **Federated Credential Management API (FedCM)** for native "Sign-In" flows, preventing IdP tracking of Relying Parties before user consent.

#### DON'Ts:
*   **DON'T** assume a third party is privacy-safe because it is popular.
*   **DON'T** load third-party scripts on pages handling sensitive data (e.g., checkout, health info) unless strictly necessary.

#### Code Examples:

**Privacy-Preserving Social Sharing (HTML)**
```html
<!-- No JS SDK required -->
<a href="https://x.com/intent/tweet?text=Check%20this%20out&url=https%3A%2F%2Fexample.com" 
   rel="noopener" target="_blank">
   Share on X
</a>
```

**Video Façade Pattern (HTML/JS)**
```html
<div id="video-container" data-video-id="abc123">
  <img src="https://img.youtube.com/vi/abc123/maxresdefault.jpg" alt="Play Video" id="play-btn">
</div>

<script>
document.getElementById('play-btn').addEventListener('click', function() {
  const container = document.getElementById('video-container');
  const videoId = container.dataset.videoId;
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1`;
  iframe.allowFullscreen = true;
  iframe.title = 'Video player';
  container.replaceChildren(iframe);
});
</script>
```

**FedCM Sign-In (JavaScript)**
```javascript
try {
  const credential = await navigator.credentials.get({
    identity: {
      providers: [{
        configURL: "https://idp.example/fedcm.json",
        clientId: "rp-client-id-123",
        nonce: "a_secure_random_nonce_value"
      }]
    }
  });
  authenticateWithBackend(credential.token);
} catch (error) {
  // Handle FedCM login failure
}
```

### 5. Privacy-Preserving Headers

Use standard HTTP headers so the browser enforces privacy boundaries.

#### DOs:
*   **DO** use `Permissions-Policy` to disable powerful features (camera, microphone, geolocation) by default; enable only where required.
*   **DO** set a strict `Referrer-Policy` to prevent leaking sensitive URL parameters to third parties.

#### Code Examples:

**Strict Referrer Policy (HTTP)**
```http
Referrer-Policy: strict-origin-when-cross-origin
```

**Defensive Permissions Policy (HTTP)**
Disables powerful features for all origins by default.
```http
Permissions-Policy: geolocation=(), camera=(), microphone=(), accelerometer=()
```

### 6. Fingerprinting and User-Agent Reduction

Avoid covert user identification from device configuration. Fingerprinting removes control: it relies on unchanging traits and happens invisibly, so users cannot opt out or clear the identifier.

#### DOs:
*   **DO** use **Feature Detection**, not User-Agent sniffing, to check browser capabilities.
*   **DO** use **User-Agent Client Hints** (UA-CH), if supported, when specific device targeting is required.

#### DON'Ts:
*   **DON'T** use canvas rendering, font lists, or audio/video device enumerations to build a fingerprint.
*   **DON'T** rely on the full granularity of traditional `navigator.userAgent`.

#### Code Examples:

**Feature Detection (JavaScript)**
```javascript
// GOOD: Check if the API exists
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(...);
} else {
  // Fallback
}

// BAD: Sniffing UA
// if (navigator.userAgent.includes("Chrome/100")) ...
```

**User-Agent Client Hints (JavaScript)**
```javascript
if (navigator.userAgentData) {
  navigator.userAgentData.getHighEntropyValues(["platformVersion", "architecture"])
    .then(ua => {
      console.log(ua.platformVersion);
    });
}
```

### 7. Data Rights and User Control

Let users exercise rights over personal data.

#### DOs:
*   **DO** provide clear mechanisms for users to **access** all data collected about them.
*   **DO** implement automated or easy manual **data deletion** (erasure) flows.
*   **DO** let users correct inaccurate identity information.

#### DON'Ts:
*   **DON'T** make deletion difficult or require support contact if sign-up was automated.
*   **DON'T** retaliate against users exercising data rights by denying access to non-dependent services.
