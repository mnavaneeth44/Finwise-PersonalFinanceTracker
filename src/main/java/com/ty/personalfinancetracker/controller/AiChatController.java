
package com.ty.personalfinancetracker.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.ty.personalfinancetracker.service.AiChatService;

@RestController
@RequestMapping("/ai")
@CrossOrigin(origins = "*")
public class AiChatController {

    private final AiChatService aiChatService;

    public AiChatController(AiChatService aiChatService) {
        this.aiChatService = aiChatService;
    }

    @PostMapping("/chat")
    public ResponseEntity<ChatResponse> chat(
            @RequestBody ChatRequest request) {

        if (request.message() == null ||
                request.message().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(new ChatResponse("Please enter a question."));
        }

        String answer =
                aiChatService.askQuestion(request.message());

        return ResponseEntity.ok(new ChatResponse(answer));
    }

    public record ChatRequest(String message) {}

    public record ChatResponse(String response) {}
}
