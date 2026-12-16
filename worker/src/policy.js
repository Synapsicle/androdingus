export const OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";
export const OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models?output_modalities=text";

export function isExplicitFreeModelId(modelId) {
    return typeof modelId === "string"
        && modelId.length > 5
        && modelId.endsWith(":free")
        && !/\s/.test(modelId);
}

export function liveFreeModelIds(models) {
    return new Set((Array.isArray(models) ? models : [])
        .map(model => typeof model === "string" ? model : model?.id)
        .filter(isExplicitFreeModelId));
}

export function approvedFreeModelIds(config, availableIds) {
    const available = availableIds instanceof Set ? availableIds : new Set();
    return [...new Set((Array.isArray(config?.approvedModels) ? config.approvedModels : [])
        .filter(id => isExplicitFreeModelId(id) && available.has(id)))];
}

export function resolveSelectedFreeModel(config, requestedModel, availableIds) {
    const available = availableIds instanceof Set ? availableIds : new Set();
    const defaultModel = config?.defaultModel;
    if (!isExplicitFreeModelId(defaultModel) || !available.has(defaultModel)) {
        throw new Error("No available free model is configured. Ask an administrator to choose a current :free model in AI settings.");
    }

    const selectedModel = requestedModel || defaultModel;
    if (!isExplicitFreeModelId(selectedModel)) {
        throw new Error("Only explicitly free OpenRouter models ending in :free are allowed.");
    }
    const allowed = config?.userModelSelectionEnabled
        ? approvedFreeModelIds(config, available)
        : [defaultModel];
    if (!available.has(selectedModel) || !allowed.includes(selectedModel)) {
        throw new Error("That free model is unavailable or not approved for this account. No paid model was substituted.");
    }
    return selectedModel;
}

export function filterFreeModels(models) {
    return (Array.isArray(models) ? models : [])
        .filter(model => isExplicitFreeModelId(model?.id))
        .filter(model => !Array.isArray(model.endpoints) || model.endpoints.includes("/api/v1/chat/completions"))
        .map(model => ({ id: model.id, name: String(model.name || model.id).slice(0, 120) }))
        .sort((a, b) => a.name.localeCompare(b.name));
}

export function createOpenRouterPayload(model, messages) {
    if (!isExplicitFreeModelId(model)) throw new Error("Only explicitly free OpenRouter model IDs are permitted.");
    return {
        model,
        messages,
        stream: true,
        max_tokens: 1200,
        temperature: 0.6,
        provider: { allow_fallbacks: false }
    };
}