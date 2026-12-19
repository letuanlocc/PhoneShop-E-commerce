import app from "../../app.js";
import request from "supertest";

export async function createCsrfAgent() {
    const agent = request.agent(app);
    const response = await agent.get("/csrf-token");
    const token = response.body?.token;

    if (!response.ok || typeof token !== "string") {
        throw new Error("Could not initialize CSRF test agent");
    }

    agent.set("x-csrf-token", token);
    
    return agent;
}
