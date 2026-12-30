// NautaCloud AI is offered as a service with a single model, so the screen names the service and not the model behind
// it. Pickers still list the model by name, since that is what is picked.
export const hidesModelName = (providerID: string | undefined) => providerID === "nautacloud"
