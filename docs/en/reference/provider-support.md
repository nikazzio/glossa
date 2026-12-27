---
title: Translation providers
---

# Translation providers

Glossa integrates remote LLM services, Ollama and OpenAI-compatible endpoints.
DeepL is available as the initial stage in DeepL Hybrid mode. This table
describes implemented roles without ranking model quality by brand.

| Provider | Configuration | Role |
| --- | --- | --- |
| Gemini | API key and model | LLM stages and assessment |
| OpenAI | API key and model | LLM stages and assessment |
| Anthropic | API key and model | LLM stages and assessment |
| DeepSeek | API key and model | LLM stages and assessment |
| DeepL | API key and translation options | Initial translation in DeepL Hybrid |
| Ollama | Server URL and installed model | LLM stages and assessment |
| Custom | Endpoint profile, model and credentials if required | Stages supported by the configured service |

## Credentials

Open **Settings → Models**. Keys are stored in the operating system’s
credential store when available; otherwise Glossa uses an encrypted local
store. Keys are not included in application backups.

Requests send the text and context required by a stage to its selected provider.
Choosing Ollama for translation does not make other operations local: also
check the evaluator, prompt refinement and any memory services. An Ollama
server configured on another computer receives requests at that address.

## Model list

OpenAI, Anthropic, Gemini and DeepSeek models are updated with **Sync models**,
the icon next to “Models” in the service’s tab. It needs the key. The service
states which models are available with that key; prices, context and capabilities
come from [models.dev](https://models.dev), a public catalogue maintained by its
community, which receives neither the key nor your data. The list stays on your
computer and works offline until the next sync. If either source does not
answer, the current list stays in use.

- Models are listed by generation, newest first, then cheapest first.
- The **tick** next to each model decides whether it appears in the program’s
  choices. At first the latest generation and the models already in use are
  active; those arriving with a sync must be ticked. At least one stays active.
  A model in use without a tick stays chosen where it is and keeps working.
- Changing service proposes the cheapest active model.
- Models that do not output only text, single-purpose variants and dated copies
  of the same model are left out.
- A model due to close shows an icon with the date. OpenAI and Anthropic state
  it; Gemini and DeepSeek do not.
- With Gemini and DeepSeek, a superseded name now answered by another model
  counts as no longer available.
- A model that is no longer available leaves the lists. Where it was in use its
  name stays, with a warning: you choose the replacement.
- A price the source does not state is shown as not available and the cost is
  not estimated.

Ollama models are the installed ones and all appear.

### Services to be tested

Anthropic, Gemini and DeepSeek follow the official documentation but have been
checked only with simulated answers: **they have not been tested with a real key
yet**. Syncing, reasoning, temperature and long answers may not work. If you have
a key and want to help, try a chunk or a page and describe the result in a
[GitHub issue](https://github.com/nikazzio/glossa/issues), with the service, the
model and the error text. Never include the key.

## Custom endpoints

A Custom profile contains a name, base URL, authentication requirement and
associated key. The name and URL must be valid before saving or testing.
Remote endpoints require HTTPS; HTTP is accepted only for `localhost`,
`127.0.0.1` and `::1`.

In a stage, select Custom, choose the profile and enter the model identifier.
OpenAI compatibility describes the protocol; it does not guarantee support
for every option or response format. Use the connection test and a chunk
trial to verify the configuration.

## Ollama

Install Ollama and download a model suitable for your hardware using the
instructions for your distribution. Configure its server URL in Glossa and
refresh the model list. The server must be running before processing; if
your installation does not start it automatically, use `ollama serve`.

Performance and capabilities depend on the model, available memory and
request length. Use reasoning options only with models that support them.
A standard local server does not require an API key.

## Selection and diagnosis

Evaluate a model on representative passages, considering accuracy, register,
glossary compliance, latency and usage. Keep the assessment criteria fixed
while comparing configurations. Model availability, quotas and pricing depend
on the service; the application’s catalogue does not replace your account’s
terms.

See [Troubleshooting](./troubleshooting) for connection, quota and response errors.
