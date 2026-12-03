---
name: pqc-audit
description: Audit a repository for quantum-vulnerable cryptography in application code, dependencies, and deployment configuration. Use for post-quantum readiness reviews and prioritized migration inventories.
license: MIT
compatibility: Requires read access to the repository being audited.
---

# Audit post-quantum cryptography readiness

Identify quantum-vulnerable uses of public-key encryption, key establishment, and digital signatures. Keep the default audit read-only. Use repository artifacts, available dependency metadata, version-specific upstream sources, and any runtime evidence the user supplies. Verify live systems only when explicitly requested.

## Trace cryptography from the caller to the provider

1. **Map what runs.** Identify deployable components, supported targets, and release or build systems that establish trust. Inspect application code, build and deployment settings, infrastructure definitions, CI, and checked-in public certificate metadata. Distinguish production, release, development, and test paths. Record which components and configurations the evidence covers.
2. **Find direct and implicit uses.** Search exact names and protocol identifiers such as RSA-OAEP, RSA-PSS, DSA, DH/DHE, ECDH/ECDHE, ECDSA, X25519, Ed25519, `RS256`, `ES256`, and `ssh-rsa`. Also trace signing, verification, key generation, key agreement, and wrapping APIs and wrappers whose defaults may be implicit. Check TLS and mTLS, SSH, identity tokens, PKI, managed key services, envelope encryption, and software or firmware signing where used. Determine which operations still accept classical keys, signatures, or ciphertext, including compatibility paths.
3. **Follow dependency paths.** Use manifests, lockfiles, existing dependency graphs or SBOMs, vendored sources, and image or runtime version declarations. Include direct and transitive packages, language standard libraries, native providers, and services that perform crypto on the application's behalf. Trace each relevant caller or framework default to the selected provider and resolved version. Verify its implementation or documented defaults for the configured platform, feature flags, and overrides. Record the dependency chain and version evidence. Treat a package name or an available algorithm as a search lead and look for a reachable call, applicable default, or enabled configuration before reporting it.
4. **Check every connection leg and role.** For TLS, review the client-to-edge, edge-to-origin, and relevant internal connections independently. Establish key agreement from the group and peer authentication from signature schemes and certificate chains. A TLS 1.3 cipher suite identifies the bulk cipher and hash. For SSH, review key exchange, host authentication, and user authentication. Distinguish provider support, allowed options, defaults, and observed negotiation. Cite the exact configuration or observation that supports the finding. [NIST transition guidance](https://csrc.nist.gov/pubs/ir/8547/final), [Cloudflare deployment examples](https://developers.cloudflare.com/ssl/post-quantum-cryptography/pqc-cloudflare-products/)

## Classify each use

- Flag classical-only public-key uses even when they use large keys or ephemeral key exchange. Check the key establishment or wrapping behind bulk encryption. Flag symmetric or hash parameters that fall short of an applicable security target and cite the required strength and security property. [NIST IR 8547](https://csrc.nist.gov/pubs/ir/8547/final)
- Evaluate a verified classical/PQ hybrid as one construction for the role it protects. For example, `X25519MLKEM768` provides hybrid TLS key agreement. Check for classical-only negotiation through fallback, peer capabilities, or configuration overrides, and assess certificate authentication separately. For signatures, check which signatures the verifier requires and flag acceptance paths that can authorize with a classical signature alone. [IETF RFC 10024](https://datatracker.ietf.org/doc/html/rfc10024), [Cloudflare origin key exchange](https://developers.cloudflare.com/ssl/origin-configuration/automatic-key-exchange/)
- Verify exact algorithms and variants against the applicable protocol and security profile. Use ML-KEM for key establishment and ML-DSA or SLH-DSA for signatures as NIST standards baselines. Resolve older names such as Kyber, Dilithium, and SPHINCS+ to the implemented variant before attributing standards compliance. Check actual library versions, configuration, and peer support before suggesting migration targets. [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final), [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final), [FIPS 205](https://csrc.nist.gov/pubs/fips/205/final)

## Rank and report

Use the user's priority scheme if supplied. Otherwise use these tiers and order findings within each tier by impact, exposure, protection lifetime, and migration lead time.

- **P1** covers long-lived sensitive data at risk of harvest-now, decrypt-later attacks and hard-to-replace cryptography that anchors high-impact trust, such as a firmware root or widely deployed update verification key. Apply relevant migration deadlines when they affect urgency.
- **P2** covers other material production or release uses, including active compatibility paths with narrower exposure, shorter protection needs, or replaceable trust.
- **P3** covers limited-impact uses, such as isolated development or test paths and optional integrations with limited reach. Assess CI credentials and signing by the production trust they grant.

Use the available evidence to estimate priority when exposure or lifetime is uncertain and say which fact could change the ranking. The joint statement and companion NSA advisory provide context for accelerating inventory and prioritizing difficult-to-update trust roots. [ONCD, NSA, and CISA joint statement](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/), [NSA migration advisory](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)

Return a numbered list in priority order. For each entry include the priority tier, algorithm and role, affected component and environment, evidence with `path:line` or an authoritative reference, resolved provider and dependency chain where applicable, reason for the priority, and a concrete verification or migration action.

Label each entry **observed** for supplied or authorized runtime evidence, **confirmed in code or config** for an explicit selection, enabled fallback, or traced default for the reviewed version, or **inferred** for a credible use with a missing link such as deployment state or peer negotiation. Name the missing evidence and how to obtain it. Keep priority tied to impact and evidence labels tied to confidence. Group findings with the same cause and migration action while retaining their affected locations.

Close with the scope reviewed and coverage gaps such as unresolved dependency versions, unavailable provider or managed-service configuration, and unverified negotiation. When the list is empty, state that the review found no gaps in the inspected scope and identify any remaining blind spots.
