/** Nine native observations on 2026-12-20. Only digests and non-sensitive provenance are published.
 * Both V2 methods use the earlier observation. Review expires seven UTC days from the first date.
 */
import type { DeploymentPolicyManifest } from "./runtimeModelPolicyBootstrap";

export const RELEASE_GATEWAY_POLICY_MANIFEST_V22 = {
  "manifestId": "cortex-gateway-agent-defaults-2026-10-08",
  "revision": 22,
  "classification": "reviewed-actual",
  "artifactRevision": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5",
  "evidenceHash": "b229c0738db0f6297fd136b493435e2b27b440ecebaa1ccde2555ba0d272b20a",
  "acceptanceHash": "a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e",
  "budgetWindowMs": 86400000,
  "policies": [
    {
      "policyId": "cortex-model-defaults-v22",
      "version": 22,
      "scope": "deployment",
      "rules": {
        "allowedModels": [
          "openai/gpt-4o-mini",
          "openai/gpt-4o",
          "openai/text-embedding-3-small",
          "openai/text-embedding-3-large",
          "openai/gpt-image-2.5-flare"
        ],
        "interfaces": [
          "chat",
          "embedding",
          "image"
        ],
        "capabilities": [
          "text",
          "structured",
          "embedding",
          "tools",
          "image"
        ],
        "allowedOptions": [],
        "allowedTools": [
          "memory_recall",
          "memory_remember",
          "media_image_generate",
          "media_video_generate",
          "artifact_read"
        ],
        "fallbackModels": [],
        "limits": {
          "inputTokens": 32768,
          "contextTokens": 65536,
          "outputTokens": 512,
          "toolSteps": 4,
          "timeoutMs": 60000,
          "operationBudgetUnits": 2000000,
          "runBudgetUnits": 3000000,
          "tenantBudgetUnits": 10000000,
          "concurrency": 2
        },
        "pins": {
          "promptVersion": "memory-schema-prompt-v2",
          "schemaVersion": "facts-v1",
          "extractionVersion": "task04-qualification-e1",
          "toolRegistryVersion": "none-v1",
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "manual-plain-8192-512"
        }
      }
    },
    {
      "policyId": "cortex-conversation-title-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "conversation.title",
      "rules": {
        "modelId": "openai/gpt-4o",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "manual-title-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-facts-resolution-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "facts.resolve",
      "rules": {
        "pins": {
          "schemaVersion": "conflicts-v1",
          "promptVersion": "memory-schema-prompt-v2",
          "boundRevision": "manual-plain-8192-512",
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "toolRegistryVersion": "none-v1"
        },
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-agent-response-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "agent.respond",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "boundRevision": "manual-agent-v2-32768-256",
          "toolRegistryVersion": "cortex-media-tools-v2",
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0"
        },
        "allowedTools": [
          "memory_recall",
          "memory_remember",
          "media_image_generate",
          "media_video_generate",
          "artifact_read"
        ],
        "limits": {
          "inputTokens": 32768,
          "contextTokens": 65536,
          "outputTokens": 256,
          "toolSteps": 1,
          "timeoutMs": 60000,
          "operationBudgetUnits": 100000,
          "runBudgetUnits": 3000000,
          "tenantBudgetUnits": 10000000,
          "concurrency": 2
        }
      }
    },
    {
      "policyId": "cortex-image-generation-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "media.image.generate",
      "rules": {
        "modelId": "openai/gpt-image-2.5-flare",
        "nativeInterface": "image",
        "capabilities": [
          "image"
        ],
        "allowedTools": [],
        "limits": {
          "inputTokens": 8192,
          "contextTokens": 16384,
          "outputTokens": 1,
          "toolSteps": 0,
          "timeoutMs": 60000,
          "operationBudgetUnits": 2000000,
          "runBudgetUnits": 3000000,
          "tenantBudgetUnits": 10000000,
          "concurrency": 2
        },
        "pins": {
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "image25-flare-1024-low-png-v1",
          "toolRegistryVersion": "none-v1"
        }
      }
    },
    {
      "policyId": "cortex-memory-extract-observed-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "memory.extract",
      "rules": {
        "pins": {
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "memory-json-schema-8192-512-v1",
          "promptVersion": "memory-extraction-assertions-prompt-v6",
          "toolRegistryVersion": "none-v1"
        },
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "limits": {
          "runBudgetUnits": 2000000
        },
        "allowedTools": []
      }
    },
    {
      "policyId": "cortex-embedding-memory-observed-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "embedding.memory",
      "rules": {
        "modelId": "openai/text-embedding-3-small",
        "nativeInterface": "embedding",
        "pins": {
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "manual-small-8192-1536",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-embedding-query-observed-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "embedding.query",
      "rules": {
        "modelId": "openai/text-embedding-3-small",
        "nativeInterface": "embedding",
        "pins": {
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "manual-small-8192-1536",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-memory-summarize-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "memory.summarize",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "manual-plain-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-artifact-text-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "artifact.text",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "manual-plain-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-artifact-code-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "artifact.code",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "manual-plain-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-artifact-sheet-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "artifact.sheet",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "manual-plain-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-artifact-suggestions-v22",
      "version": 22,
      "scope": "deployment",
      "operationKey": "artifact.suggestions",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
          "boundRevision": "manual-plain-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    }
  ],
  "qualifications": [
    {
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "capabilities": [
        "text",
        "structured"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 3000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "provenance": "Observed plain group 481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "boundRevision": "manual-plain-8192-512",
      "receiptId": "RELEASE22-plain-124f48880758e4dd3133",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0"
    },
    {
      "modelId": "openai/gpt-4o",
      "nativeInterface": "chat",
      "capabilities": [
        "text",
        "structured"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 3000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "provenance": "Observed title group d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "boundRevision": "manual-title-8192-512",
      "receiptId": "RELEASE22-title-267c87aed3b496a69654",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0"
    },
    {
      "modelId": "openai/text-embedding-3-small",
      "nativeInterface": "embedding",
      "capabilities": [
        "embedding"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 3000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "provenance": "Observed small group 6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "boundRevision": "manual-small-8192-1536",
      "receiptId": "RELEASE22-small-9175f7e6f97a9539e4fe",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0"
    },
    {
      "modelId": "openai/text-embedding-3-large",
      "nativeInterface": "embedding",
      "capabilities": [
        "embedding"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 3000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "coversAllProviderCharges": true,
        "provenance": "Observed large group aa4ca46eed2592a9cc03d5f4b7d41e83f3341ab4f4d52509a50827c01a33a155. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained."
      },
      "boundRevision": "manual-large-8192-3072",
      "receiptId": "RELEASE22-large-dd90db203cd5117d785a",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0"
    },
    {
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "capabilities": [
        "text",
        "tools"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 32768,
        "contextTokens": 65536,
        "outputTokens": 256,
        "toolSteps": 1,
        "timeoutMs": 60000,
        "operationBudgetUnits": 100000,
        "runBudgetUnits": 3000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "coversAllProviderCharges": true,
        "provenance": "Observed v2 group b482399336c925a006b5a460f55dbacb92cac8bcbf3e0d7d470a5917ef3745c7. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained."
      },
      "boundRevision": "manual-agent-v2-32768-256",
      "receiptId": "RELEASE22-v2-bb3948031db940a2e44b",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0"
    },
    {
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "capabilities": [
        "text",
        "structured"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 3000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "provenance": "Observed jsonExtract group 1f12279b3df5dbb1392949ea1970ed6652a4a1f63f3757aed6a1556a4da7644a. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "boundRevision": "memory-json-schema-8192-512-v1",
      "receiptId": "RELEASE22-jsonExtract-53661c1ab8bae6a665a5",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0"
    },
    {
      "receiptId": "RELEASE22-v1-f2d9e6a2690c31acee75",
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "capabilities": [
        "text",
        "tools"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 32768,
        "contextTokens": 65536,
        "outputTokens": 512,
        "toolSteps": 4,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 2000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "coversAllProviderCharges": true,
        "provenance": "Observed v1 group c7950db2e5a7412b2b23ed0fa640b15df6ed5a8e342c4872e7f4724c827283b8. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained."
      },
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "boundRevision": "agent-tools-32768-512-v1"
    },
    {
      "modelId": "openai/gpt-image-2.5-flare",
      "nativeInterface": "image",
      "capabilities": [
        "image"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 1,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 2000000,
        "runBudgetUnits": 3000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 2000000,
        "coversAllProviderCharges": true,
        "provenance": "Observed image group 59f21fe3409508f8ccb0ff6cd2fc516e942bedd1c0a918d11d9ec097e29bc247. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained."
      },
      "boundRevision": "image25-flare-1024-low-png-v1",
      "receiptId": "RELEASE22-image-462047d703bedb6ae189",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0"
    },
    {
      "receiptId": "RELEASE22-plain-e4f632a04238e2a2dedd",
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "capabilities": [
        "text",
        "structured"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 2000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "provenance": "Observed plain group 481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "boundRevision": "text-8192-512-schema-v2"
    },
    {
      "receiptId": "RELEASE22-title-c31ddbd495f52748df8d",
      "modelId": "openai/gpt-4o",
      "nativeInterface": "chat",
      "capabilities": [
        "text",
        "structured"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 2000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "provenance": "Observed title group d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "boundRevision": "text-8192-512-schema-v2"
    },
    {
      "receiptId": "RELEASE22-small-ed55d87943c2a4af763b",
      "modelId": "openai/text-embedding-3-small",
      "nativeInterface": "embedding",
      "capabilities": [
        "embedding"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 2000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "provenance": "Observed small group 6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "boundRevision": "text-8192-512-schema-v2"
    },
    {
      "receiptId": "RELEASE22-large-2495200750e36396a66d",
      "modelId": "openai/text-embedding-3-large",
      "nativeInterface": "embedding",
      "capabilities": [
        "embedding"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 2000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "coversAllProviderCharges": true,
        "provenance": "Observed large group aa4ca46eed2592a9cc03d5f4b7d41e83f3341ab4f4d52509a50827c01a33a155. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained."
      },
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "boundRevision": "task10-large-8192-3072-v1"
    },
    {
      "receiptId": "RELEASE22-v2-858711a3f0c5315981b4",
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "capabilities": [
        "text",
        "tools"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 32768,
        "contextTokens": 65536,
        "outputTokens": 256,
        "toolSteps": 1,
        "timeoutMs": 60000,
        "operationBudgetUnits": 100000,
        "runBudgetUnits": 3000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "coversAllProviderCharges": true,
        "provenance": "Observed v2 group b482399336c925a006b5a460f55dbacb92cac8bcbf3e0d7d470a5917ef3745c7. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained."
      },
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "boundRevision": "agent-tools-v2-32768-256-shared3m-v1"
    },
    {
      "receiptId": "RELEASE22-plain-a87e9522f4fe428918bb",
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "capabilities": [
        "text",
        "structured"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 2000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "provenance": "Observed plain group 481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "boundRevision": "text-8192-512-schema-observed-20261009"
    },
    {
      "receiptId": "RELEASE22-small-0e0c7f51c89635ed69ab",
      "modelId": "openai/text-embedding-3-small",
      "nativeInterface": "embedding",
      "capabilities": [
        "embedding"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 2000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "provenance": "Observed small group 6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "boundRevision": "small-8192-1536-observed-20261009"
    },
    {
      "receiptId": "RELEASE22-title-41adc9e83a10c24d3960",
      "modelId": "openai/gpt-4o",
      "nativeInterface": "chat",
      "capabilities": [
        "text",
        "structured"
      ],
      "allowedOptions": [],
      "limits": {
        "inputTokens": 8192,
        "contextTokens": 16384,
        "outputTokens": 512,
        "toolSteps": 0,
        "timeoutMs": 60000,
        "operationBudgetUnits": 200000,
        "runBudgetUnits": 2000000,
        "tenantBudgetUnits": 10000000,
        "concurrency": 2
      },
      "costBound": {
        "kind": "qualified-call-ceiling",
        "maximumCostUnits": 100000,
        "provenance": "Observed title group d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d. Actual evidence review a3d7137f55f795f29bc2cca22f361df6f78d9d7cb698ed4595ce3c8d99de352e. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "boundRevision": "title-8192-512-observed-20261009"
    }
  ],
  "dispatchEvidence": [
    {
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "providerVersion": "0.2.1",
      "boundRevision": "manual-plain-8192-512",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "plain-chat-cookbook-utf8-v1",
        "featureEnvelope": "plain-chat-v1",
        "revision": 1,
        "proofHash": "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632",
        "documentHash": "8dbaf3c5f3853563f3b12ffa83dd9dde45ce09a5dd0292d5c483a8cd053ace22",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632"
      },
      "receiptId": "RELEASE22-plain-124f48880758e4dd3133",
      "evidenceHash": "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727432542,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/gpt-4o",
      "nativeInterface": "chat",
      "providerVersion": "0.2.1",
      "boundRevision": "manual-title-8192-512",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "plain-chat-cookbook-utf8-v1",
        "featureEnvelope": "plain-chat-v1",
        "revision": 1,
        "proofHash": "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d",
        "documentHash": "536ac0e4c88791b9f82193cf7d75467ef35bcfebbc9860fd0e62a8efd1fc874e",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d"
      },
      "receiptId": "RELEASE22-title-267c87aed3b496a69654",
      "evidenceHash": "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727433841,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/text-embedding-3-small",
      "nativeInterface": "embedding",
      "providerVersion": "0.2.1",
      "boundRevision": "manual-small-8192-1536",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "default-embedding-utf8-v1",
        "featureEnvelope": "default-embedding-v1",
        "revision": 1,
        "proofHash": "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7",
        "documentHash": "2ec5838b926ec51260ad46c94db4c81e7c3e91291c8c3c253b755d363e0ad3df",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 0,
        "maximumEmbeddingValues": 1,
        "proofHash": "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7"
      },
      "terminalModelId": "text-embedding-3-small",
      "receiptId": "RELEASE22-small-9175f7e6f97a9539e4fe",
      "evidenceHash": "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727435670,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/text-embedding-3-large",
      "nativeInterface": "embedding",
      "providerVersion": "0.2.1",
      "boundRevision": "manual-large-8192-3072",
      "embeddingProfile": {
        "profileId": "cortex-text-large-3072-v1",
        "modelId": "openai/text-embedding-3-large",
        "dimensions": 3072,
        "normalization": "text-nfc-lf-v1",
        "chunking": "codepoint-1600-overlap-200-v1",
        "indexName": "by_large_embedding_v1"
      },
      "terminalModelId": "text-embedding-3-large",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "profile-embedding-utf8-v1",
        "revision": 1,
        "featureEnvelope": "profile-embedding-v1",
        "proofHash": "aa4ca46eed2592a9cc03d5f4b7d41e83f3341ab4f4d52509a50827c01a33a155",
        "documentHash": "4d666fba5a67384d5f4162896a1676f0a4c2394e6e09a7d8efdd2e6db58a717c",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 131072,
        "maximumOutputTokens": 0,
        "maximumEmbeddingValues": 1,
        "proofHash": "aa4ca46eed2592a9cc03d5f4b7d41e83f3341ab4f4d52509a50827c01a33a155"
      },
      "receiptId": "RELEASE22-large-dd90db203cd5117d785a",
      "evidenceHash": "aa4ca46eed2592a9cc03d5f4b7d41e83f3341ab4f4d52509a50827c01a33a155",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727436456,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "providerVersion": "0.2.1",
      "boundRevision": "manual-agent-v2-32768-256",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "supportsStream": true,
      "toolContract": {
        "registryVersion": "cortex-media-tools-v2",
        "toolsCanonical": "[{\"description\":\"Recall authorized Cortex memory.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"limit\":{\"maximum\":10,\"minimum\":1,\"type\":\"integer\"},\"text\":{\"maxLength\":4096,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"text\",\"limit\"],\"type\":\"object\"},\"name\":\"memory_recall\",\"type\":\"function\"},{\"description\":\"Remember explicit information in authorized Cortex memory.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"text\":{\"maxLength\":4096,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"text\"],\"type\":\"object\"},\"name\":\"memory_remember\",\"type\":\"function\"},{\"description\":\"Create one governed image and return its durable job and artifact references.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"prompt\":{\"maxLength\":1024,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"prompt\"],\"type\":\"object\"},\"name\":\"media_image_generate\",\"type\":\"function\"},{\"description\":\"Create one governed video job and return its durable job and artifact references.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"prompt\":{\"maxLength\":1024,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"prompt\"],\"type\":\"object\"},\"name\":\"media_video_generate\",\"type\":\"function\"},{\"description\":\"Read authorized artifact metadata and immutable asset references.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"artifactId\":{\"maxLength\":256,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"artifactId\"],\"type\":\"object\"},\"name\":\"artifact_read\",\"type\":\"function\"}]",
        "maximumToolCalls": 1
      },
      "inputBound": {
        "ruleId": "agent-tools-chat-utf8-v1",
        "revision": 1,
        "featureEnvelope": "agent-tools-chat-v2",
        "proofHash": "b482399336c925a006b5a460f55dbacb92cac8bcbf3e0d7d470a5917ef3745c7",
        "documentHash": "1014397a9a0eec429a45f7df1499ac105e232478c3e264954be19d762fa8daac",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 256,
        "maximumEmbeddingValues": 1,
        "proofHash": "b482399336c925a006b5a460f55dbacb92cac8bcbf3e0d7d470a5917ef3745c7"
      },
      "receiptId": "RELEASE22-v2-bb3948031db940a2e44b",
      "evidenceHash": "b482399336c925a006b5a460f55dbacb92cac8bcbf3e0d7d470a5917ef3745c7",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727437360,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "providerVersion": "0.2.1",
      "boundRevision": "memory-json-schema-8192-512-v1",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "memory-json-schema-chat-utf8-v1",
        "revision": 1,
        "featureEnvelope": "memory-extract-json-schema-v1",
        "proofHash": "1f12279b3df5dbb1392949ea1970ed6652a4a1f63f3757aed6a1556a4da7644a",
        "documentHash": "62869ac5e9bebf9eafef52eb6df8d5552ed345005cad4e500da1b0c75b4b747a",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "1f12279b3df5dbb1392949ea1970ed6652a4a1f63f3757aed6a1556a4da7644a"
      },
      "receiptId": "RELEASE22-jsonExtract-53661c1ab8bae6a665a5",
      "evidenceHash": "1f12279b3df5dbb1392949ea1970ed6652a4a1f63f3757aed6a1556a4da7644a",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727440559,
      "expiresAt": 1798329600000
    },
    {
      "receiptId": "RELEASE22-v1-f2d9e6a2690c31acee75",
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "evidenceHash": "c7950db2e5a7412b2b23ed0fa640b15df6ed5a8e342c4872e7f4724c827283b8",
      "providerVersion": "0.2.1",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "boundRevision": "agent-tools-32768-512-v1",
      "checkedAt": 1797727442653,
      "expiresAt": 1798329600000,
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "supportsStream": true,
      "toolContract": {
        "registryVersion": "cortex-memory-tools-v1",
        "toolsCanonical": "[{\"description\":\"Recall authorized Cortex memory.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"limit\":{\"maximum\":10,\"minimum\":1,\"type\":\"integer\"},\"text\":{\"maxLength\":4096,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"text\",\"limit\"],\"type\":\"object\"},\"name\":\"memory_recall\",\"type\":\"function\"},{\"description\":\"Remember explicit information in authorized Cortex memory.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"text\":{\"maxLength\":4096,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"text\"],\"type\":\"object\"},\"name\":\"memory_remember\",\"type\":\"function\"}]",
        "maximumToolCalls": 4
      },
      "inputBound": {
        "ruleId": "agent-tools-chat-utf8-v1",
        "revision": 1,
        "featureEnvelope": "agent-tools-chat-v1",
        "proofHash": "c7950db2e5a7412b2b23ed0fa640b15df6ed5a8e342c4872e7f4724c827283b8",
        "documentHash": "fbcba102d911e7e022e53ab228b85e2abb2f8ea8aaa200870de9fe51fe65d71e",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "c7950db2e5a7412b2b23ed0fa640b15df6ed5a8e342c4872e7f4724c827283b8"
      }
    },
    {
      "boundRevision": "image25-flare-1024-low-png-v1",
      "checkedAt": 1797727444395,
      "evidenceHash": "59f21fe3409508f8ccb0ff6cd2fc516e942bedd1c0a918d11d9ec097e29bc247",
      "expiresAt": 1798329600000,
      "inputBound": {
        "documentHash": "17584010a3e68aae240e8f4f55ab9249734e8c1d8f63e56f0ba4ed18c4a7362f",
        "featureEnvelope": "media-image-v1",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5",
        "proofHash": "59f21fe3409508f8ccb0ff6cd2fc516e942bedd1c0a918d11d9ec097e29bc247",
        "revision": 1,
        "ruleId": "media-native-utf8-v1"
      },
      "mediaContract": {
        "callbacks": false,
        "inputProtocol": "none",
        "maximumInputAssetBytes": 0,
        "maximumResultBytes": 20000000,
        "options": {
          "kind": "image",
          "n": 1,
          "outputFormat": "png",
          "quality": "low",
          "size": "1024x1024"
        },
        "terminalIdentity": "requested-only",
        "usage": "optional",
        "version": 1
      },
      "modelId": "openai/gpt-image-2.5-flare",
      "nativeInterface": "image",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "providerVersion": "0.2.1",
      "receiptId": "RELEASE22-image-462047d703bedb6ae189",
      "resultBound": {
        "maximumEmbeddingValues": 1,
        "maximumOutputTokens": 0,
        "maximumPrivateResultBytes": 60000,
        "proofHash": "59f21fe3409508f8ccb0ff6cd2fc516e942bedd1c0a918d11d9ec097e29bc247"
      },
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1"
    },
    {
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "providerVersion": "0.2.1",
      "boundRevision": "text-8192-512-schema-v2",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "plain-chat-cookbook-utf8-v1",
        "featureEnvelope": "plain-chat-v1",
        "revision": 1,
        "proofHash": "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632",
        "documentHash": "8dbaf3c5f3853563f3b12ffa83dd9dde45ce09a5dd0292d5c483a8cd053ace22",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632"
      },
      "receiptId": "RELEASE22-plain-e4f632a04238e2a2dedd",
      "evidenceHash": "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727432542,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/gpt-4o",
      "nativeInterface": "chat",
      "providerVersion": "0.2.1",
      "boundRevision": "text-8192-512-schema-v2",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "plain-chat-cookbook-utf8-v1",
        "featureEnvelope": "plain-chat-v1",
        "revision": 1,
        "proofHash": "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d",
        "documentHash": "536ac0e4c88791b9f82193cf7d75467ef35bcfebbc9860fd0e62a8efd1fc874e",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d"
      },
      "receiptId": "RELEASE22-title-c31ddbd495f52748df8d",
      "evidenceHash": "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727433841,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/text-embedding-3-small",
      "nativeInterface": "embedding",
      "providerVersion": "0.2.1",
      "boundRevision": "text-8192-512-schema-v2",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "default-embedding-utf8-v1",
        "featureEnvelope": "default-embedding-v1",
        "revision": 1,
        "proofHash": "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7",
        "documentHash": "2ec5838b926ec51260ad46c94db4c81e7c3e91291c8c3c253b755d363e0ad3df",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 0,
        "maximumEmbeddingValues": 1,
        "proofHash": "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7"
      },
      "terminalModelId": "text-embedding-3-small",
      "receiptId": "RELEASE22-small-ed55d87943c2a4af763b",
      "evidenceHash": "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727435670,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/text-embedding-3-large",
      "nativeInterface": "embedding",
      "providerVersion": "0.2.1",
      "boundRevision": "task10-large-8192-3072-v1",
      "embeddingProfile": {
        "profileId": "cortex-text-large-3072-v1",
        "modelId": "openai/text-embedding-3-large",
        "dimensions": 3072,
        "normalization": "text-nfc-lf-v1",
        "chunking": "codepoint-1600-overlap-200-v1",
        "indexName": "by_large_embedding_v1"
      },
      "terminalModelId": "text-embedding-3-large",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "profile-embedding-utf8-v1",
        "revision": 1,
        "featureEnvelope": "profile-embedding-v1",
        "proofHash": "aa4ca46eed2592a9cc03d5f4b7d41e83f3341ab4f4d52509a50827c01a33a155",
        "documentHash": "4d666fba5a67384d5f4162896a1676f0a4c2394e6e09a7d8efdd2e6db58a717c",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 131072,
        "maximumOutputTokens": 0,
        "maximumEmbeddingValues": 1,
        "proofHash": "aa4ca46eed2592a9cc03d5f4b7d41e83f3341ab4f4d52509a50827c01a33a155"
      },
      "receiptId": "RELEASE22-large-2495200750e36396a66d",
      "evidenceHash": "aa4ca46eed2592a9cc03d5f4b7d41e83f3341ab4f4d52509a50827c01a33a155",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727436456,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "providerVersion": "0.2.1",
      "boundRevision": "agent-tools-v2-32768-256-shared3m-v1",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "supportsStream": true,
      "toolContract": {
        "registryVersion": "cortex-media-tools-v2",
        "toolsCanonical": "[{\"description\":\"Recall authorized Cortex memory.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"limit\":{\"maximum\":10,\"minimum\":1,\"type\":\"integer\"},\"text\":{\"maxLength\":4096,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"text\",\"limit\"],\"type\":\"object\"},\"name\":\"memory_recall\",\"type\":\"function\"},{\"description\":\"Remember explicit information in authorized Cortex memory.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"text\":{\"maxLength\":4096,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"text\"],\"type\":\"object\"},\"name\":\"memory_remember\",\"type\":\"function\"},{\"description\":\"Create one governed image and return its durable job and artifact references.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"prompt\":{\"maxLength\":1024,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"prompt\"],\"type\":\"object\"},\"name\":\"media_image_generate\",\"type\":\"function\"},{\"description\":\"Create one governed video job and return its durable job and artifact references.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"prompt\":{\"maxLength\":1024,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"prompt\"],\"type\":\"object\"},\"name\":\"media_video_generate\",\"type\":\"function\"},{\"description\":\"Read authorized artifact metadata and immutable asset references.\",\"inputSchema\":{\"additionalProperties\":false,\"properties\":{\"artifactId\":{\"maxLength\":256,\"minLength\":1,\"type\":\"string\"}},\"required\":[\"artifactId\"],\"type\":\"object\"},\"name\":\"artifact_read\",\"type\":\"function\"}]",
        "maximumToolCalls": 1
      },
      "inputBound": {
        "ruleId": "agent-tools-chat-utf8-v1",
        "revision": 1,
        "featureEnvelope": "agent-tools-chat-v2",
        "proofHash": "b482399336c925a006b5a460f55dbacb92cac8bcbf3e0d7d470a5917ef3745c7",
        "documentHash": "1014397a9a0eec429a45f7df1499ac105e232478c3e264954be19d762fa8daac",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 256,
        "maximumEmbeddingValues": 1,
        "proofHash": "b482399336c925a006b5a460f55dbacb92cac8bcbf3e0d7d470a5917ef3745c7"
      },
      "receiptId": "RELEASE22-v2-858711a3f0c5315981b4",
      "evidenceHash": "b482399336c925a006b5a460f55dbacb92cac8bcbf3e0d7d470a5917ef3745c7",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727437360,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "providerVersion": "0.2.1",
      "boundRevision": "text-8192-512-schema-observed-20261009",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "plain-chat-cookbook-utf8-v1",
        "featureEnvelope": "plain-chat-v1",
        "revision": 1,
        "proofHash": "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632",
        "documentHash": "8dbaf3c5f3853563f3b12ffa83dd9dde45ce09a5dd0292d5c483a8cd053ace22",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632"
      },
      "receiptId": "RELEASE22-plain-a87e9522f4fe428918bb",
      "evidenceHash": "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727432542,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/text-embedding-3-small",
      "nativeInterface": "embedding",
      "providerVersion": "0.2.1",
      "boundRevision": "small-8192-1536-observed-20261009",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "default-embedding-utf8-v1",
        "featureEnvelope": "default-embedding-v1",
        "revision": 1,
        "proofHash": "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7",
        "documentHash": "2ec5838b926ec51260ad46c94db4c81e7c3e91291c8c3c253b755d363e0ad3df",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 0,
        "maximumEmbeddingValues": 1,
        "proofHash": "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7"
      },
      "terminalModelId": "text-embedding-3-small",
      "receiptId": "RELEASE22-small-0e0c7f51c89635ed69ab",
      "evidenceHash": "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727435670,
      "expiresAt": 1798329600000
    },
    {
      "modelId": "openai/gpt-4o",
      "nativeInterface": "chat",
      "providerVersion": "0.2.1",
      "boundRevision": "title-8192-512-observed-20261009",
      "terminalCost": "unavailable",
      "terminalProof": "provider-terminal-v1",
      "inputBound": {
        "ruleId": "plain-chat-cookbook-utf8-v1",
        "featureEnvelope": "plain-chat-v1",
        "revision": 1,
        "proofHash": "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d",
        "documentHash": "536ac0e4c88791b9f82193cf7d75467ef35bcfebbc9860fd0e62a8efd1fc874e",
        "nativeTransformHash": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d"
      },
      "receiptId": "RELEASE22-title-41adc9e83a10c24d3960",
      "evidenceHash": "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d",
      "priceRevision": "refresh-2026-12-20-7a8584000bfdb96733ffabf0",
      "checkedAt": 1797727433841,
      "expiresAt": 1798329600000
    }
  ]
} as const satisfies DeploymentPolicyManifest;

export const RELEASE_GATEWAY_POLICY_V22_OBSERVATIONS = {
  "sourceArtifactBinding": {
    "sourceCommit": "8d25dbd3c543cea7a49d7c8da5acba674057cee9",
    "sourceTree": "2f6662148e8f66dc7ee1edf284589fce94010830",
    "sourceFilesHash": "5b6d09208a3517a5e5a90b1e62f7c73083a9b67023154cab286bee5d995eae6d",
    "nativePackagesHash": "8927226b66b3043f7fb06a127fcbf32006617564b4861e5fa32b6683d6535a36",
    "operators": [
      {
        "commit": "95b29ba67adc1d158afacdf69fcd79cd0e52de62",
        "tree": "51024a23bc8fb24286e026b7da4466f0f6ceb861",
        "templateHash": "28b24ff083634e98288bd34872959d433778496c7fb48521d39d147eb91b4496"
      }
    ]
  },
  "groups": [
    {
      "id": "plain",
      "entries": [
        {
          "mode": "plain",
          "run": 50560799551,
          "requestHash": "1e6be75cd826e0bec5a048f952c48fae4ce9440b292fec7ae665230e97d10158",
          "observationHash": "6570568c32d07ef72e719413c871e20527fe2a3d35649e271d124c0b51d35088",
          "checkedAt": 1797727432542,
          "completedAt": 1797727433333
        }
      ],
      "checkedAt": 1797727432542,
      "expiresAt": 1798329600000,
      "documentHash": "8dbaf3c5f3853563f3b12ffa83dd9dde45ce09a5dd0292d5c483a8cd053ace22",
      "evidenceHash": "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632"
    },
    {
      "id": "title",
      "entries": [
        {
          "mode": "title",
          "run": 50560799551,
          "requestHash": "d7cd2c4e22c2eb9edb9748addc56238b7acf0c194a747a601c86b17dcbe25c31",
          "observationHash": "697803c50a4caee7d97666b51a2bb8722026c1c1baf929c633926f2aa3a826fa",
          "checkedAt": 1797727433841,
          "completedAt": 1797727434977
        }
      ],
      "checkedAt": 1797727433841,
      "expiresAt": 1798329600000,
      "documentHash": "536ac0e4c88791b9f82193cf7d75467ef35bcfebbc9860fd0e62a8efd1fc874e",
      "evidenceHash": "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d"
    },
    {
      "id": "small",
      "entries": [
        {
          "mode": "small",
          "run": 50560799551,
          "requestHash": "72f7b791a4920a22612bd3cdfc7c06de8e8d2a9a0a0dfc55166d052186b59235",
          "observationHash": "7d3fb86ce30186ce2c4b245b64ae8b1a1910700fdb7cdede95762f29ffedaadf",
          "checkedAt": 1797727435670,
          "completedAt": 1797727435976
        }
      ],
      "checkedAt": 1797727435670,
      "expiresAt": 1798329600000,
      "documentHash": "2ec5838b926ec51260ad46c94db4c81e7c3e91291c8c3c253b755d363e0ad3df",
      "evidenceHash": "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7"
    },
    {
      "id": "large",
      "entries": [
        {
          "mode": "large",
          "run": 50560799551,
          "requestHash": "9652799c05002c18e39c10839b01c5086b11c380893522162c740e9147cebd44",
          "observationHash": "504be9580c44a3500ceeb5407f44baf9ae9fcbb113884c99b9de55b93da9f49a",
          "checkedAt": 1797727436456,
          "completedAt": 1797727436856
        }
      ],
      "checkedAt": 1797727436456,
      "expiresAt": 1798329600000,
      "documentHash": "4d666fba5a67384d5f4162896a1676f0a4c2394e6e09a7d8efdd2e6db58a717c",
      "evidenceHash": "aa4ca46eed2592a9cc03d5f4b7d41e83f3341ab4f4d52509a50827c01a33a155"
    },
    {
      "id": "v2",
      "entries": [
        {
          "mode": "toolsGenerate",
          "run": 50560799551,
          "requestHash": "59bede89ce8880bdab357aa3961537e12aaa1de435d2fbd69d12c06b8d895ede",
          "observationHash": "bf5db0998df32d956b035b60807642adc4a813614064b0db8cce4761b502e579",
          "checkedAt": 1797727437360,
          "completedAt": 1797727438440
        },
        {
          "mode": "toolsStream",
          "run": 50560799551,
          "requestHash": "daace2695ccc367a3389b57d3b831e9eac5ae6358875a1ac9ffdc24c6546bfb1",
          "observationHash": "a70411265f2df22715d3d0eb5995e06caf23d46bd38e3444f5f998bacbe79e32",
          "checkedAt": 1797727438964,
          "completedAt": 1797727439946
        }
      ],
      "checkedAt": 1797727437360,
      "expiresAt": 1798329600000,
      "documentHash": "1014397a9a0eec429a45f7df1499ac105e232478c3e264954be19d762fa8daac",
      "evidenceHash": "b482399336c925a006b5a460f55dbacb92cac8bcbf3e0d7d470a5917ef3745c7"
    },
    {
      "id": "jsonExtract",
      "entries": [
        {
          "mode": "jsonExtract",
          "run": 50560799551,
          "requestHash": "3dd860e234cace4d7394ccddf9e09548f31f5d46be5f051526d15aa15a7a339c",
          "observationHash": "20186b58779fe96098bb0059ec58d912064a109569eaeb4bfc69a6f0f555847a",
          "checkedAt": 1797727440559,
          "completedAt": 1797727441841
        }
      ],
      "checkedAt": 1797727440559,
      "expiresAt": 1798329600000,
      "documentHash": "62869ac5e9bebf9eafef52eb6df8d5552ed345005cad4e500da1b0c75b4b747a",
      "evidenceHash": "1f12279b3df5dbb1392949ea1970ed6652a4a1f63f3757aed6a1556a4da7644a"
    },
    {
      "id": "v1",
      "entries": [
        {
          "mode": "v1",
          "run": 50560799551,
          "requestHash": "8ef506120345e74fd86070ae8542e501cf7a4dee10ace5f8d601fe4d55f49856",
          "observationHash": "cfd502f472b118c4d1d021eaeff6f2d6dda20da931d21f41bbb0aba93c3d83e0",
          "checkedAt": 1797727442653,
          "completedAt": 1797727443853
        }
      ],
      "checkedAt": 1797727442653,
      "expiresAt": 1798329600000,
      "documentHash": "fbcba102d911e7e022e53ab228b85e2abb2f8ea8aaa200870de9fe51fe65d71e",
      "evidenceHash": "c7950db2e5a7412b2b23ed0fa640b15df6ed5a8e342c4872e7f4724c827283b8"
    },
    {
      "id": "image",
      "entries": [
        {
          "mode": "image",
          "run": 50560799551,
          "requestHash": "3a668ff5dc2776c2d3a3280d553c8c84b9e172173b793ada7d7f946c17ec691c",
          "observationHash": "fac7a8c13b56139e8636994e32509de2b57bcbc15b9267d112dff22413f49a9b",
          "checkedAt": 1797727444395,
          "completedAt": 1797727449937
        }
      ],
      "checkedAt": 1797727444395,
      "expiresAt": 1798329600000,
      "documentHash": "17584010a3e68aae240e8f4f55ab9249734e8c1d8f63e56f0ba4ed18c4a7362f",
      "evidenceHash": "59f21fe3409508f8ccb0ff6cd2fc516e942bedd1c0a918d11d9ec097e29bc247"
    }
  ],
  "evidenceBinding": {
    "artifactRevision": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5",
    "prices": "7a8584000bfdb96733ffabf0a1200933cc5c1272391fd368c5b8637057304fa0",
    "groups": [
      "481c1556a75a55d0bcc6329254aa7b8e67bbc5127cff5f0282c6b31baea98632",
      "d1ba34bfa59889e3027681fa5dbec1414da2cb37ccd1edd2fa9cbce1af556f5d",
      "6e93b7730f7089b6aa0f9f39e6cc063fb3a532a74fb7f50d9ce8cb3b9db15aa7",
      "aa4ca46eed2592a9cc03d5f4b7d41e83f3341ab4f4d52509a50827c01a33a155",
      "b482399336c925a006b5a460f55dbacb92cac8bcbf3e0d7d470a5917ef3745c7",
      "1f12279b3df5dbb1392949ea1970ed6652a4a1f63f3757aed6a1556a4da7644a",
      "c7950db2e5a7412b2b23ed0fa640b15df6ed5a8e342c4872e7f4724c827283b8",
      "59f21fe3409508f8ccb0ff6cd2fc516e942bedd1c0a918d11d9ec097e29bc247"
    ],
    "batches": [
      {
        "run": 50560799551,
        "attempt": 1,
        "job": 156010678401,
        "verificationHash": "c2d4917e31d9b725decb92d0bcec2cef60b02a57928e3b5009df2a0982130588",
        "cleanupHash": "cb803a34bba2531cda1fbcaf962ad57f36681f9d309fd63ab1f10757471f0a42",
        "rowAuditHash": "b3efe8cd89c665075d79dd9b15a1dfcedb78fc8dd21ceb71f85a725ff96bbbe4",
        "retiredAtCommit": "4e38a47a1e64e82fda5e58ef10651dedd4e76c76"
      }
    ]
  },
  "evidenceReview": {
    "artifactRevision": "0228647c007a378984f7c685c7f4248da103e3eb35bfa24b0e0af1d6e99b91e5",
    "evidenceHash": "b229c0738db0f6297fd136b493435e2b27b440ecebaa1ccde2555ba0d272b20a",
    "scope": "Native observations, contract equivalence, accounting and scoped cleanup",
    "reviewedContractsHash": "594401b1ea7495e8f4df61433251b79882d5f1a766cb415dbbf828ab20dcfb72",
    "observedMethods": 9,
    "issuedAttempts": 9,
    "unconfirmedAttempts": 0,
    "possibleLiabilityUnits": 2800000,
    "actualUsdSettlementClaim": false,
    "reviewUntil": 1798329600000,
    "cutoffRule": "Seven UTC days including the first observation date, limited by each observation plus seven days",
    "v1": {
      "streamObserved": true,
      "generationSeparatelyObserved": false,
      "toolEffectsExecuted": false
    },
    "v2": {
      "generationObserved": true,
      "streamObserved": true,
      "toolEffectsExecuted": false
    },
    "image": {
      "mimeType": "image/png",
      "width": 1024,
      "height": 1024,
      "terminalIdentity": "requested-only",
      "costReported": false
    },
    "cleanup": "CLI journal retired and original function inventory independently verified",
    "releaseChecksIncluded": false
  }
} as const;
