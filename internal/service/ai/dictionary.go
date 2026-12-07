package aiservice

import (
	"context"
	"encoding/json"
	"strings"
)

type DictionaryLookupResult struct {
	PartOfSpeech string `json:"part_of_speech"`
	DefinitionEn string `json:"definition_en"`
	ExampleEn    string `json:"example_en"`
	MeaningFa    string `json:"meaning_fa"`
}

const dictionaryPrompt = `You are a Longman-style learner's dictionary writer.
Given an English word (and optional context sentence), return JSON with:
1. "part_of_speech": e.g. "noun", "verb", "adjective", "adverb", "phrase"
2. "definition_en": ONE clear, simple English definition written using basic everyday English (Longman 2000-word defining vocabulary style), max 18 words. Never repeat the word itself in the definition.
3. "example_en": ONE natural, practical everyday example sentence using the word (max 14 words).
4. "meaning_fa": concise, natural Persian translation of the word (1 to 4 words, matching the context if provided).

Return ONLY valid JSON matching those 4 keys.`

// LookupDictionaryWord generates a Longman-style simple English definition, example, and Persian meaning.
func (s Service) LookupDictionaryWord(ctx context.Context, word, contextSentence string) (DictionaryLookupResult, error) {
	payload, _ := json.Marshal(map[string]string{
		"word":    strings.TrimSpace(word),
		"context": strings.TrimSpace(contextSentence),
	})
	var out DictionaryLookupResult
	_, err := s.completeJSON(ctx, "aiservice.LookupDictionaryWord", dictionaryPrompt, string(payload), &out)
	return out, err
}

