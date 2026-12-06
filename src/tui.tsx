import React, { useState, useEffect, useRef } from "react";
import { render, Box, Text, useInput } from "ink";
import TextInput from "ink-text-input";

const PROVIDERS = ["google", "cloudflare", "nvidia", "cohere", "zai", "groq", "ovhcloud", "pollinations"];

function TUI() {
  const [metrics, setMetrics] = useState<Record<string, any>>({});
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastProvider, setLastProvider] = useState("");

  // Auto-refresh metrics
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const resp = await fetch("http://localhost:3000/metrics");
        const data = await resp.json();
        setMetrics(data.metrics);
      } catch {}
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Handle Enter
  useInput((_, key) => {
    if (key.return && input.trim() && !loading) {
      sendMessage();
    }
  });

  async function sendMessage() {
    const userMsg = input.trim();
    if (!userMsg) return;

    const newMessages = [...messages, { role: "user", content: userMsg }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const resp = await fetch("http://localhost:3000/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });
      const data = await resp.json();
      const reply = data.choices?.[0]?.message?.content || "(sin respuesta)";
      const provider = data.provider || "unknown";
      setLastProvider(provider);
      setMessages([...newMessages, { role: "assistant", content: reply }]);
    } catch (e: any) {
      setMessages([...newMessages, { role: "assistant", content: `⚠️ Error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  // Mostrar últimas 4 mensajes (2 pares)
  const visible = messages.slice(-4);

  return (
    <Box flexDirection="column" padding={1}>
      <Text color="cyan" bold>🏎️ Free LLM Gateway — TUI</Text>
      <Text> </Text>

      {/* Metrics */}
      {PROVIDERS.map((p) => {
        const m = metrics[p] || { requests: 0, errors: 0, tokens: 0, lastUsed: 0 };
        const color = m.errors > 0 ? "yellow" : "green";
        const status = m.errors > 0 ? "⚠️" : "✅";
        return (
          <Box key={p} flexDirection="row">
            <Text color={color}>{status}</Text>
            <Text> {p.padEnd(14)}</Text>
            <Text color="blue">{`req: ${m.requests}`.padEnd(10)}</Text>
            <Text color={m.errors > 0 ? "yellow" : "default"}>{`err: ${m.errors}`.padEnd(8)}</Text>
            <Text color="cyan">{`tokens: ${m.tokens}`}</Text>
          </Box>
        );
      })}

      <Text> </Text>
      <Text color="gray">{`Total tokens: ${PROVIDERS.reduce((s, p) => s + (metrics[p]?.tokens || 0), 0)}`}</Text>
      <Text>{"─".repeat(50)}</Text>
      <Text> </Text>

      {/* Chat */}
      <Text color="magenta" bold>💬 Chat:</Text>
      {visible.length === 0 && <Text color="gray"> Escribe algo y presiona Enter...</Text>}
      {visible.map((msg: any, i: number) => (
        <Box key={i} flexDirection="row">
          <Text color={msg.role === "user" ? "green" : "cyan"} bold>
            {msg.role === "user" ? "Tú: " : `IA (${lastProvider}): `}
          </Text>
          <Text>{msg.content.slice(0, 80)}{msg.content.length > 80 ? "..." : ""}</Text>
        </Box>
      ))}
      {loading && <Text color="yellow"> ⏳ Pensando...</Text>}
      <Text> </Text>

      {/* Input */}
      <Box flexDirection="row">
        <Text color="green" bold>❯ </Text>
        <TextInput value={input} onChange={setInput} placeholder="Escribe y presiona Enter" />
      </Box>
      <Text> </Text>
      <Text color="gray">Ctrl+C para salir | Auto-refresh: 3s</Text>
    </Box>
  );
}

render(<TUI />);   