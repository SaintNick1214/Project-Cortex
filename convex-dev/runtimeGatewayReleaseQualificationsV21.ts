/** Native observations on 2026-12-12. Only digests and non-sensitive provenance are published.
 * The initial stream remains unqualified. The two V2 observations use the earlier timestamp.
 * The review cutoff is measured from the start of the first observed UTC date.
 */
import type { DeploymentPolicyManifest } from "./runtimeModelPolicyBootstrap";

export const RELEASE_GATEWAY_POLICY_MANIFEST_V21 = {
  "manifestId": "cortex-gateway-agent-defaults-2026-10-08",
  "revision": 21,
  "classification": "reviewed-actual",
  "artifactRevision": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02",
  "evidenceHash": "334a8b68d69bb8853496d3dfbfdefa93976475505f34e2145ae3c0ac2e683f0b",
  "acceptanceHash": "78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229",
  "budgetWindowMs": 86400000,
  "policies": [
    {
      "policyId": "cortex-model-defaults-v21",
      "version": 21,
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
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
          "boundRevision": "manual-plain-8192-512"
        }
      }
    },
    {
      "policyId": "cortex-conversation-title-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "conversation.title",
      "rules": {
        "modelId": "openai/gpt-4o",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
          "boundRevision": "manual-title-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-facts-resolution-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "facts.resolve",
      "rules": {
        "pins": {
          "schemaVersion": "conflicts-v1",
          "promptVersion": "memory-schema-prompt-v2",
          "boundRevision": "manual-plain-8192-512",
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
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
      "policyId": "cortex-agent-response-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "agent.respond",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "boundRevision": "manual-agent-v2-32768-256",
          "toolRegistryVersion": "cortex-media-tools-v2",
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084"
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
      "policyId": "cortex-image-generation-v21",
      "version": 21,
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
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
          "boundRevision": "image25-flare-1024-low-png-v1",
          "toolRegistryVersion": "none-v1"
        }
      }
    },
    {
      "policyId": "cortex-memory-extract-observed-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "memory.extract",
      "rules": {
        "pins": {
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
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
      "policyId": "cortex-embedding-memory-observed-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "embedding.memory",
      "rules": {
        "modelId": "openai/text-embedding-3-small",
        "nativeInterface": "embedding",
        "pins": {
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
          "boundRevision": "manual-small-8192-1536",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-embedding-query-observed-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "embedding.query",
      "rules": {
        "modelId": "openai/text-embedding-3-small",
        "nativeInterface": "embedding",
        "pins": {
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
          "boundRevision": "manual-small-8192-1536",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-memory-summarize-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "memory.summarize",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
          "boundRevision": "manual-plain-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-artifact-text-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "artifact.text",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
          "boundRevision": "manual-plain-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-artifact-code-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "artifact.code",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
          "boundRevision": "manual-plain-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-artifact-sheet-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "artifact.sheet",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
          "boundRevision": "manual-plain-8192-512",
          "toolRegistryVersion": "none-v1"
        },
        "limits": {
          "runBudgetUnits": 2000000
        }
      }
    },
    {
      "policyId": "cortex-artifact-suggestions-v21",
      "version": 21,
      "scope": "deployment",
      "operationKey": "artifact.suggestions",
      "rules": {
        "modelId": "openai/gpt-4o-mini",
        "nativeInterface": "chat",
        "pins": {
          "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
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
        "provenance": "Observed plain group a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "boundRevision": "manual-plain-8192-512",
      "receiptId": "RELEASE21-plain-4b5226b8e428fe21e147",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084"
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
        "provenance": "Observed title group 204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "boundRevision": "manual-title-8192-512",
      "receiptId": "RELEASE21-title-5bac82b54054e1d02a91",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084"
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
        "provenance": "Observed small group ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "boundRevision": "manual-small-8192-1536",
      "receiptId": "RELEASE21-small-d538b960cce3b76c4ca6",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084"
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
        "provenance": "Observed large group 8dc2baedb407d27f2897db1d96ca39367a84b878cc9d1344c9c9405aaef0f387. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained."
      },
      "boundRevision": "manual-large-8192-3072",
      "receiptId": "RELEASE21-large-fce17794f834b3a652cf",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084"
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
        "provenance": "Observed v2 group 4690fa5dbeee62333fb2ef0c9b65f9a6272b3a3b618705248707e97b35fddb98. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained."
      },
      "boundRevision": "manual-agent-v2-32768-256",
      "receiptId": "RELEASE21-v2-2576b330f9c9011f3be1",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084"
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
        "provenance": "Observed jsonExtract group 2782061807538806f0b866142d9755b6598ee64243f268d20c69bf5c4e1a43b0. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "boundRevision": "memory-json-schema-8192-512-v1",
      "receiptId": "RELEASE21-jsonExtract-ac9435e32f1ce8abeeca",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084"
    },
    {
      "receiptId": "RELEASE21-v1-5c2ad4194fba230f4589",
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
        "provenance": "Observed v1 group 9ca253f27869a7f7b06effbcf059bdee345573266876957b12653e0885405fdf. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained."
      },
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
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
        "provenance": "Observed image group e67001418658521948ed3248e9fe2e05e3539fab606282a9a16181d8ab5c070a. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained."
      },
      "boundRevision": "image25-flare-1024-low-png-v1",
      "receiptId": "RELEASE21-image-649c7c1742694fdc51da",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084"
    },
    {
      "receiptId": "RELEASE21-plain-ab46a7acf9d52a8ee1a2",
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
        "provenance": "Observed plain group a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "boundRevision": "text-8192-512-schema-v2"
    },
    {
      "receiptId": "RELEASE21-title-6f963d1466d4e022ca66",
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
        "provenance": "Observed title group 204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "boundRevision": "text-8192-512-schema-v2"
    },
    {
      "receiptId": "RELEASE21-small-6f9fdeea0249188155b4",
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
        "provenance": "Observed small group ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "boundRevision": "text-8192-512-schema-v2"
    },
    {
      "receiptId": "RELEASE21-large-f82a31eca4d300e4ab8a",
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
        "provenance": "Observed large group 8dc2baedb407d27f2897db1d96ca39367a84b878cc9d1344c9c9405aaef0f387. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained."
      },
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "boundRevision": "task10-large-8192-3072-v1"
    },
    {
      "receiptId": "RELEASE21-v2-bde8e413511056909331",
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
        "provenance": "Observed v2 group 4690fa5dbeee62333fb2ef0c9b65f9a6272b3a3b618705248707e97b35fddb98. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained."
      },
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "boundRevision": "agent-tools-v2-32768-256-shared3m-v1"
    },
    {
      "receiptId": "RELEASE21-plain-9efe99b3589f151143c6",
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
        "provenance": "Observed plain group a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "boundRevision": "text-8192-512-schema-observed-20261009"
    },
    {
      "receiptId": "RELEASE21-small-285003e4c2e4f6c9743f",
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
        "provenance": "Observed small group ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "boundRevision": "small-8192-1536-observed-20261009"
    },
    {
      "receiptId": "RELEASE21-title-0184fbc7e5e8aa45e38f",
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
        "provenance": "Observed title group 204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294. Actual evidence review 78e4ae51c9c27a0c18d0863381f466b063693d52d3ad0551155faf7df2d1d229. Unknown liability retained.",
        "coversAllProviderCharges": true
      },
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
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
        "proofHash": "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6",
        "documentHash": "8dbaf3c5f3853563f3b12ffa83dd9dde45ce09a5dd0292d5c483a8cd053ace22",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6"
      },
      "receiptId": "RELEASE21-plain-4b5226b8e428fe21e147",
      "evidenceHash": "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109129851,
      "expiresAt": 1797638400000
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
        "proofHash": "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294",
        "documentHash": "536ac0e4c88791b9f82193cf7d75467ef35bcfebbc9860fd0e62a8efd1fc874e",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294"
      },
      "receiptId": "RELEASE21-title-5bac82b54054e1d02a91",
      "evidenceHash": "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109134645,
      "expiresAt": 1797638400000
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
        "proofHash": "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0",
        "documentHash": "2ec5838b926ec51260ad46c94db4c81e7c3e91291c8c3c253b755d363e0ad3df",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 0,
        "maximumEmbeddingValues": 1,
        "proofHash": "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0"
      },
      "terminalModelId": "text-embedding-3-small",
      "receiptId": "RELEASE21-small-d538b960cce3b76c4ca6",
      "evidenceHash": "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109138251,
      "expiresAt": 1797638400000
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
        "proofHash": "8dc2baedb407d27f2897db1d96ca39367a84b878cc9d1344c9c9405aaef0f387",
        "documentHash": "4d666fba5a67384d5f4162896a1676f0a4c2394e6e09a7d8efdd2e6db58a717c",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 131072,
        "maximumOutputTokens": 0,
        "maximumEmbeddingValues": 1,
        "proofHash": "8dc2baedb407d27f2897db1d96ca39367a84b878cc9d1344c9c9405aaef0f387"
      },
      "receiptId": "RELEASE21-large-fce17794f834b3a652cf",
      "evidenceHash": "8dc2baedb407d27f2897db1d96ca39367a84b878cc9d1344c9c9405aaef0f387",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109141563,
      "expiresAt": 1797638400000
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
        "proofHash": "4690fa5dbeee62333fb2ef0c9b65f9a6272b3a3b618705248707e97b35fddb98",
        "documentHash": "1014397a9a0eec429a45f7df1499ac105e232478c3e264954be19d762fa8daac",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 256,
        "maximumEmbeddingValues": 1,
        "proofHash": "4690fa5dbeee62333fb2ef0c9b65f9a6272b3a3b618705248707e97b35fddb98"
      },
      "receiptId": "RELEASE21-v2-2576b330f9c9011f3be1",
      "evidenceHash": "4690fa5dbeee62333fb2ef0c9b65f9a6272b3a3b618705248707e97b35fddb98",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109145668,
      "expiresAt": 1797638400000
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
        "proofHash": "2782061807538806f0b866142d9755b6598ee64243f268d20c69bf5c4e1a43b0",
        "documentHash": "62869ac5e9bebf9eafef52eb6df8d5552ed345005cad4e500da1b0c75b4b747a",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "2782061807538806f0b866142d9755b6598ee64243f268d20c69bf5c4e1a43b0"
      },
      "receiptId": "RELEASE21-jsonExtract-ac9435e32f1ce8abeeca",
      "evidenceHash": "2782061807538806f0b866142d9755b6598ee64243f268d20c69bf5c4e1a43b0",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797110635555,
      "expiresAt": 1797638400000
    },
    {
      "receiptId": "RELEASE21-v1-5c2ad4194fba230f4589",
      "modelId": "openai/gpt-4o-mini",
      "nativeInterface": "chat",
      "evidenceHash": "9ca253f27869a7f7b06effbcf059bdee345573266876957b12653e0885405fdf",
      "providerVersion": "0.2.1",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "boundRevision": "agent-tools-32768-512-v1",
      "checkedAt": 1797110639521,
      "expiresAt": 1797638400000,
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
        "proofHash": "9ca253f27869a7f7b06effbcf059bdee345573266876957b12653e0885405fdf",
        "documentHash": "fbcba102d911e7e022e53ab228b85e2abb2f8ea8aaa200870de9fe51fe65d71e",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "9ca253f27869a7f7b06effbcf059bdee345573266876957b12653e0885405fdf"
      }
    },
    {
      "boundRevision": "image25-flare-1024-low-png-v1",
      "checkedAt": 1797110643516,
      "evidenceHash": "e67001418658521948ed3248e9fe2e05e3539fab606282a9a16181d8ab5c070a",
      "expiresAt": 1797638400000,
      "inputBound": {
        "documentHash": "17584010a3e68aae240e8f4f55ab9249734e8c1d8f63e56f0ba4ed18c4a7362f",
        "featureEnvelope": "media-image-v1",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02",
        "proofHash": "e67001418658521948ed3248e9fe2e05e3539fab606282a9a16181d8ab5c070a",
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
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "providerVersion": "0.2.1",
      "receiptId": "RELEASE21-image-649c7c1742694fdc51da",
      "resultBound": {
        "maximumEmbeddingValues": 1,
        "maximumOutputTokens": 0,
        "maximumPrivateResultBytes": 60000,
        "proofHash": "e67001418658521948ed3248e9fe2e05e3539fab606282a9a16181d8ab5c070a"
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
        "proofHash": "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6",
        "documentHash": "8dbaf3c5f3853563f3b12ffa83dd9dde45ce09a5dd0292d5c483a8cd053ace22",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6"
      },
      "receiptId": "RELEASE21-plain-ab46a7acf9d52a8ee1a2",
      "evidenceHash": "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109129851,
      "expiresAt": 1797638400000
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
        "proofHash": "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294",
        "documentHash": "536ac0e4c88791b9f82193cf7d75467ef35bcfebbc9860fd0e62a8efd1fc874e",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294"
      },
      "receiptId": "RELEASE21-title-6f963d1466d4e022ca66",
      "evidenceHash": "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109134645,
      "expiresAt": 1797638400000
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
        "proofHash": "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0",
        "documentHash": "2ec5838b926ec51260ad46c94db4c81e7c3e91291c8c3c253b755d363e0ad3df",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 0,
        "maximumEmbeddingValues": 1,
        "proofHash": "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0"
      },
      "terminalModelId": "text-embedding-3-small",
      "receiptId": "RELEASE21-small-6f9fdeea0249188155b4",
      "evidenceHash": "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109138251,
      "expiresAt": 1797638400000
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
        "proofHash": "8dc2baedb407d27f2897db1d96ca39367a84b878cc9d1344c9c9405aaef0f387",
        "documentHash": "4d666fba5a67384d5f4162896a1676f0a4c2394e6e09a7d8efdd2e6db58a717c",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 131072,
        "maximumOutputTokens": 0,
        "maximumEmbeddingValues": 1,
        "proofHash": "8dc2baedb407d27f2897db1d96ca39367a84b878cc9d1344c9c9405aaef0f387"
      },
      "receiptId": "RELEASE21-large-f82a31eca4d300e4ab8a",
      "evidenceHash": "8dc2baedb407d27f2897db1d96ca39367a84b878cc9d1344c9c9405aaef0f387",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109141563,
      "expiresAt": 1797638400000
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
        "proofHash": "4690fa5dbeee62333fb2ef0c9b65f9a6272b3a3b618705248707e97b35fddb98",
        "documentHash": "1014397a9a0eec429a45f7df1499ac105e232478c3e264954be19d762fa8daac",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 256,
        "maximumEmbeddingValues": 1,
        "proofHash": "4690fa5dbeee62333fb2ef0c9b65f9a6272b3a3b618705248707e97b35fddb98"
      },
      "receiptId": "RELEASE21-v2-bde8e413511056909331",
      "evidenceHash": "4690fa5dbeee62333fb2ef0c9b65f9a6272b3a3b618705248707e97b35fddb98",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109145668,
      "expiresAt": 1797638400000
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
        "proofHash": "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6",
        "documentHash": "8dbaf3c5f3853563f3b12ffa83dd9dde45ce09a5dd0292d5c483a8cd053ace22",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6"
      },
      "receiptId": "RELEASE21-plain-9efe99b3589f151143c6",
      "evidenceHash": "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109129851,
      "expiresAt": 1797638400000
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
        "proofHash": "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0",
        "documentHash": "2ec5838b926ec51260ad46c94db4c81e7c3e91291c8c3c253b755d363e0ad3df",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 0,
        "maximumEmbeddingValues": 1,
        "proofHash": "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0"
      },
      "terminalModelId": "text-embedding-3-small",
      "receiptId": "RELEASE21-small-285003e4c2e4f6c9743f",
      "evidenceHash": "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109138251,
      "expiresAt": 1797638400000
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
        "proofHash": "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294",
        "documentHash": "536ac0e4c88791b9f82193cf7d75467ef35bcfebbc9860fd0e62a8efd1fc874e",
        "nativeTransformHash": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02"
      },
      "resultBound": {
        "maximumPrivateResultBytes": 60000,
        "maximumOutputTokens": 512,
        "maximumEmbeddingValues": 1,
        "proofHash": "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294"
      },
      "receiptId": "RELEASE21-title-0184fbc7e5e8aa45e38f",
      "evidenceHash": "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294",
      "priceRevision": "refresh-2026-12-12-203539e859007cf721c53084",
      "checkedAt": 1797109134645,
      "expiresAt": 1797638400000
    }
  ]
} as const satisfies DeploymentPolicyManifest;

export const RELEASE_GATEWAY_POLICY_V21_OBSERVATIONS = {
  "sourceArtifactBinding": {
    "sourceCommit": "995bf58d127b15644e30ba4116ef471ab53f4b93",
    "sourceTree": "a123596e0ad95f1a9c68da846566271c04138c79",
    "sourceFilesHash": "2e0379a2c5c0ee98c0c66d0a3160066eecb1d3d5d20a44563df58bc68b36559b",
    "nativePackagesHash": "8f4ba261fe2254fa84a3b5fb44fed815411fe1c114512ca24e247478d7c9ec41",
    "operators": [
      {
        "commit": "bf0ffc109e84b15b3ae9b7ec51c13af25cd307c5",
        "tree": "eff198fc119e9a9b593668655116b1e9cb7c1716",
        "templateHash": "8949af139f96aa0b95509f42f9d68eec73eb9f8406048c76a184ee88fb40cffe"
      },
      {
        "commit": "32e35845efd50b6f1b2c028eba4a91bf0310542b",
        "tree": "f02cd255d2293d081a1fe475cc9cca4a9709359e",
        "templateHash": "8e8f51d3aacd5c313d88f5fa1608eca8b8b6dbd2042e0dc99209ed65a1547ae3"
      }
    ]
  },
  "groups": [
    {
      "id": "plain",
      "entries": [
        {
          "mode": "plain",
          "run": 49025317793,
          "requestHash": "1e6be75cd826e0bec5a048f952c48fae4ce9440b292fec7ae665230e97d10158",
          "observationHash": "8b570c5899f99483cd0b604f623e92c4dc3fab19d0276d48c98f82e281c1d4ce",
          "checkedAt": 1797109129851,
          "completedAt": 1797109130487
        }
      ],
      "checkedAt": 1797109129851,
      "expiresAt": 1797638400000,
      "documentHash": "8dbaf3c5f3853563f3b12ffa83dd9dde45ce09a5dd0292d5c483a8cd053ace22",
      "evidenceHash": "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6"
    },
    {
      "id": "title",
      "entries": [
        {
          "mode": "title",
          "run": 49025317793,
          "requestHash": "d7cd2c4e22c2eb9edb9748addc56238b7acf0c194a747a601c86b17dcbe25c31",
          "observationHash": "c85ad7e0bb5f0c7191dd582cf33ade630bddbbcab89f92d4f03862af0b7552b5",
          "checkedAt": 1797109134645,
          "completedAt": 1797109135277
        }
      ],
      "checkedAt": 1797109134645,
      "expiresAt": 1797638400000,
      "documentHash": "536ac0e4c88791b9f82193cf7d75467ef35bcfebbc9860fd0e62a8efd1fc874e",
      "evidenceHash": "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294"
    },
    {
      "id": "small",
      "entries": [
        {
          "mode": "small",
          "run": 49025317793,
          "requestHash": "72f7b791a4920a22612bd3cdfc7c06de8e8d2a9a0a0dfc55166d052186b59235",
          "observationHash": "1229a85e201cc39c4901ba2052865a6807e7aac82674522fdb9a15f4ec592748",
          "checkedAt": 1797109138251,
          "completedAt": 1797109138600
        }
      ],
      "checkedAt": 1797109138251,
      "expiresAt": 1797638400000,
      "documentHash": "2ec5838b926ec51260ad46c94db4c81e7c3e91291c8c3c253b755d363e0ad3df",
      "evidenceHash": "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0"
    },
    {
      "id": "large",
      "entries": [
        {
          "mode": "large",
          "run": 49025317793,
          "requestHash": "9652799c05002c18e39c10839b01c5086b11c380893522162c740e9147cebd44",
          "observationHash": "eeaf0c2843490c0d69874d17838107993a7297ac48454eef355be475bd302cf6",
          "checkedAt": 1797109141563,
          "completedAt": 1797109142627
        }
      ],
      "checkedAt": 1797109141563,
      "expiresAt": 1797638400000,
      "documentHash": "4d666fba5a67384d5f4162896a1676f0a4c2394e6e09a7d8efdd2e6db58a717c",
      "evidenceHash": "8dc2baedb407d27f2897db1d96ca39367a84b878cc9d1344c9c9405aaef0f387"
    },
    {
      "id": "v2",
      "entries": [
        {
          "mode": "toolsGenerate",
          "run": 49025317793,
          "requestHash": "59bede89ce8880bdab357aa3961537e12aaa1de435d2fbd69d12c06b8d895ede",
          "observationHash": "d1ab5610156137cedf8a39a534b1d613a3ced47839af359c850ce957d40e20fd",
          "checkedAt": 1797109145668,
          "completedAt": 1797109146376
        },
        {
          "mode": "toolsStream",
          "run": 49027900253,
          "requestHash": "daace2695ccc367a3389b57d3b831e9eac5ae6358875a1ac9ffdc24c6546bfb1",
          "observationHash": "fd977985725befceb02f6c0033fb257e2bc14df216570ca74759cf3fd75eadae",
          "checkedAt": 1797110631804,
          "completedAt": 1797110632554
        }
      ],
      "checkedAt": 1797109145668,
      "expiresAt": 1797638400000,
      "documentHash": "1014397a9a0eec429a45f7df1499ac105e232478c3e264954be19d762fa8daac",
      "evidenceHash": "4690fa5dbeee62333fb2ef0c9b65f9a6272b3a3b618705248707e97b35fddb98"
    },
    {
      "id": "jsonExtract",
      "entries": [
        {
          "mode": "jsonExtract",
          "run": 49027900253,
          "requestHash": "3dd860e234cace4d7394ccddf9e09548f31f5d46be5f051526d15aa15a7a339c",
          "observationHash": "98c63cb78b6822ea4ca7f0f2176c1fa2e74364415ec4c9feb82202c0a9fa7bda",
          "checkedAt": 1797110635555,
          "completedAt": 1797110636455
        }
      ],
      "checkedAt": 1797110635555,
      "expiresAt": 1797638400000,
      "documentHash": "62869ac5e9bebf9eafef52eb6df8d5552ed345005cad4e500da1b0c75b4b747a",
      "evidenceHash": "2782061807538806f0b866142d9755b6598ee64243f268d20c69bf5c4e1a43b0"
    },
    {
      "id": "v1",
      "entries": [
        {
          "mode": "v1",
          "run": 49027900253,
          "requestHash": "8ef506120345e74fd86070ae8542e501cf7a4dee10ace5f8d601fe4d55f49856",
          "observationHash": "064ffe61da3b60270700b1808ab25af0f25b86cd87277d7e6f024df4e186e66f",
          "checkedAt": 1797110639521,
          "completedAt": 1797110640218
        }
      ],
      "checkedAt": 1797110639521,
      "expiresAt": 1797638400000,
      "documentHash": "fbcba102d911e7e022e53ab228b85e2abb2f8ea8aaa200870de9fe51fe65d71e",
      "evidenceHash": "9ca253f27869a7f7b06effbcf059bdee345573266876957b12653e0885405fdf"
    },
    {
      "id": "image",
      "entries": [
        {
          "mode": "image",
          "run": 49027900253,
          "requestHash": "3a668ff5dc2776c2d3a3280d553c8c84b9e172173b793ada7d7f946c17ec691c",
          "observationHash": "9a4ea57d52e3228bd3dd3d428cda6e1ffe9bd3541eb706a05b6ff3592d0709dd",
          "checkedAt": 1797110643516,
          "completedAt": 1797110648119
        }
      ],
      "checkedAt": 1797110643516,
      "expiresAt": 1797638400000,
      "documentHash": "17584010a3e68aae240e8f4f55ab9249734e8c1d8f63e56f0ba4ed18c4a7362f",
      "evidenceHash": "e67001418658521948ed3248e9fe2e05e3539fab606282a9a16181d8ab5c070a"
    }
  ],
  "evidenceBinding": {
    "artifactRevision": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02",
    "prices": "203539e859007cf721c5308492186e4035a01d898a9ae2949e73bb883755f75a",
    "groups": [
      "a6fe4c5abb57429262194ef7977cd62f1bced8cee415395ea2b9c2697fb642e6",
      "204a5e7935caeb26f6360a389265091c5875fb2177a5ec1782ff2b719a50b294",
      "ddadf1bfee09f6bb2164fd4e470b03623e6768c63d71a48d60ba1c827d4daee0",
      "8dc2baedb407d27f2897db1d96ca39367a84b878cc9d1344c9c9405aaef0f387",
      "4690fa5dbeee62333fb2ef0c9b65f9a6272b3a3b618705248707e97b35fddb98",
      "2782061807538806f0b866142d9755b6598ee64243f268d20c69bf5c4e1a43b0",
      "9ca253f27869a7f7b06effbcf059bdee345573266876957b12653e0885405fdf",
      "e67001418658521948ed3248e9fe2e05e3539fab606282a9a16181d8ab5c070a"
    ],
    "batches": [
      {
        "run": 49025317793,
        "attempt": 1,
        "job": 150796369453,
        "verificationHash": "6604ec285ad4c7e8fb6b7516f7a05471e5fab0f42c1b770a1e4048e157877981",
        "cleanupHash": "40afa261f4ba8dd23cee41f196834fc81392a79fe0a657180434cda5fc487942",
        "rowAuditHash": "138c7969eb3986bdabfa5a0486c994fc02a6b7def5ee63d5e67bc0a3d40e236a",
        "retiredAtCommit": "e79fb01b02d5b0a86452ccaaa43f4c5ac7f5dc62"
      },
      {
        "run": 49027900253,
        "attempt": 1,
        "job": 150804684000,
        "verificationHash": "3b781916c5d4fefde5a2fa3d7b747e8e41c292d7cc585d43079644ddaf565f73",
        "cleanupHash": "9637dbe25a3424716f9c3c0fe40a28effb1d3759d43107d50a8c9561d145dbc5",
        "rowAuditHash": "0882b3b6f7635f333bce9d2902675f3dc3a8a761b6f0a031d288bf324020ae99",
        "retiredAtCommit": "91c43ab404332ecdcb1903063973ae1020d89063"
      }
    ],
    "unqualifiedAttempt": {
      "run": 49025317793,
      "mode": "toolsStream",
      "receiptHash": "46ce45262ad4db40799f84e129ac0b36ddf028192ab6f6312ef6e967bdad0689",
      "state": "unknown",
      "reservationUnits": 100000
    }
  },
  "evidenceReview": {
    "evidenceHash": "334a8b68d69bb8853496d3dfbfdefa93976475505f34e2145ae3c0ac2e683f0b",
    "artifactRevision": "531208f3f64d66558f638642ce4f02b230002e2cf8cf9e262256b23eb4f71c02",
    "scope": "Native observations, contract equivalence, accounting and scoped cleanup",
    "reviewedContractsHash": "a011262da3ccb3e3a770d90050e497669489db1a05ba4d0b805e4cb8c455b6af",
    "observedMethods": 9,
    "issuedAttempts": 10,
    "unconfirmedAttempts": 1,
    "possibleLiabilityUnits": 2900000,
    "actualUsdSettlementClaim": false,
    "reviewUntil": 1797638400000,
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
    "cleanup": "Both batches retired and independently checked",
    "releaseChecksIncluded": false
  }
} as const;
