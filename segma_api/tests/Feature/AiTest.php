<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiTest extends TestCase
{
    use RefreshDatabase;

    public function test_ai_status_is_ready_when_the_configured_model_is_installed(): void
    {
        Http::fake([
            'http://127.0.0.1:11434/api/tags' => Http::response([
                'models' => [
                    ['name' => 'qwen3:8b'],
                ],
            ]),
        ]);

        $this->getJson('/api/ask/status')
            ->assertOk()
            ->assertJson(['ready' => true]);
    }

    public function test_ai_status_is_not_ready_when_the_configured_model_is_missing(): void
    {
        Http::fake([
            'http://127.0.0.1:11434/api/tags' => Http::response([
                'models' => [
                    ['name' => 'another-model:latest'],
                ],
            ]),
        ]);

        $this->getJson('/api/ask/status')
            ->assertOk()
            ->assertJson(['ready' => false]);
    }

    public function test_ai_endpoint_rejects_empty_question(): void
    {
        $response = $this->postJson('/api/ask', [
            'question' => '',
        ]);

        $response->assertStatus(422);
    }

    public function test_ai_endpoint_accepts_a_short_question(): void
    {
        Http::fake([
            'http://127.0.0.1:11434/api/chat' => Http::response([
                'message' => [
                    'role' => 'assistant',
                    'content' => 'I can help with watches.',
                ],
                'done' => true,
            ]),
        ]);

        $this->postJson('/api/ask', [
            'question' => 'Hi',
        ])->assertOk()->assertJson([
            'answer' => 'I can help with watches.',
            'is_watch' => false,
        ]);
    }

    public function test_ai_endpoint_uses_local_ollama_chat_api(): void
    {
        Http::fake([
            'http://127.0.0.1:11434/api/chat' => Http::response([
                'message' => [
                    'role' => 'assistant',
                    'content' => 'A mechanical watch uses a mainspring.',
                ],
                'done' => true,
            ]),
        ]);

        $this->postJson('/api/ask', [
            'question' => 'How does a mechanical watch work?',
        ])->assertOk()->assertJson([
            'answer' => 'A mechanical watch uses a mainspring.',
            'is_watch' => false,
        ]);

        Http::assertSent(fn (ClientRequest $request) =>
            $request->url() === 'http://127.0.0.1:11434/api/chat'
            && $request['model'] === 'qwen3:8b'
            && $request['think'] === false
            && $request['options']['num_predict'] === 192
            && $request['stream'] === false
        );
    }
}
