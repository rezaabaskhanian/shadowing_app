package dictionaryservice

import (
	"context"
	"encoding/json"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	aiservice "shadowing-backend/internal/service/ai"
)

type Entry struct {
	Word         string `json:"word"`
	Phonetic     string `json:"phonetic"`
	PartOfSpeech string `json:"part_of_speech"`
	DefinitionEn string `json:"definition_en"`
	ExampleEn    string `json:"example_en"`
	MeaningFa    string `json:"meaning_fa"`
}

type Service struct {
	db    *pgxpool.Pool
	aiSvc aiservice.Service
	http  *http.Client
}

func New(db *pgxpool.Pool, aiSvc aiservice.Service) *Service {
	return &Service{
		db:    db,
		aiSvc: aiSvc,
		http:  &http.Client{Timeout: 4 * time.Second},
	}
}

func normalizeWord(raw string) string {
	w := strings.TrimSpace(strings.ToLower(raw))
	w = strings.Trim(w, ".,!?;:\"'()[]{}«»—–")
	return w
}

// Lookup returns a cached Longman-style English definition + Persian meaning,
// fetching and caching it on first request.
func (s *Service) Lookup(ctx context.Context, rawWord, contextSentence string) (Entry, error) {
	word := normalizeWord(rawWord)
	if word == "" {
		return Entry{}, nil
	}

	if s.db != nil {
		var cached Entry
		err := s.db.QueryRow(
			ctx,
			`SELECT word, phonetic, part_of_speech, definition_en, example_en, meaning_fa
			 FROM dictionary_entries WHERE word = $1`,
			word,
		).Scan(
			&cached.Word,
			&cached.Phonetic,
			&cached.PartOfSpeech,
			&cached.DefinitionEn,
			&cached.ExampleEn,
			&cached.MeaningFa,
		)
		if err == nil && cached.DefinitionEn != "" {
			return cached, nil
		}
	}

	entry := Entry{Word: word}

	// Best-effort phonetic & fallback definition from Free Dictionary API
	if pos, phon, def, ex := s.fetchFreeDictionary(ctx, word); true {
		entry.Phonetic = phon
		if entry.PartOfSpeech == "" {
			entry.PartOfSpeech = pos
		}
		if entry.DefinitionEn == "" {
			entry.DefinitionEn = def
		}
		if entry.ExampleEn == "" {
			entry.ExampleEn = ex
		}
	}

	// Longman-style simple English definition + Persian meaning via AI
	if aiRes, err := s.aiSvc.LookupDictionaryWord(ctx, word, contextSentence); err == nil {
		if strings.TrimSpace(aiRes.DefinitionEn) != "" {
			entry.DefinitionEn = strings.TrimSpace(aiRes.DefinitionEn)
		}
		if strings.TrimSpace(aiRes.ExampleEn) != "" {
			entry.ExampleEn = strings.TrimSpace(aiRes.ExampleEn)
		}
		if strings.TrimSpace(aiRes.PartOfSpeech) != "" {
			entry.PartOfSpeech = strings.TrimSpace(aiRes.PartOfSpeech)
		}
		if strings.TrimSpace(aiRes.MeaningFa) != "" {
			entry.MeaningFa = strings.TrimSpace(aiRes.MeaningFa)
		}
	}

	if s.db != nil && entry.DefinitionEn != "" {
		_, _ = s.db.Exec(
			ctx,
			`INSERT INTO dictionary_entries (word, phonetic, part_of_speech, definition_en, example_en, meaning_fa)
			 VALUES ($1, $2, $3, $4, $5, $6)
			 ON CONFLICT (word) DO UPDATE SET
			   phonetic = EXCLUDED.phonetic,
			   part_of_speech = EXCLUDED.part_of_speech,
			   definition_en = EXCLUDED.definition_en,
			   example_en = EXCLUDED.example_en,
			   meaning_fa = EXCLUDED.meaning_fa`,
			entry.Word,
			entry.Phonetic,
			entry.PartOfSpeech,
			entry.DefinitionEn,
			entry.ExampleEn,
			entry.MeaningFa,
		)
	}

	return entry, nil
}

func (s *Service) fetchFreeDictionary(ctx context.Context, word string) (pos, phonetic, def, example string) {
	req, err := http.NewRequestWithContext(
		ctx,
		http.MethodGet,
		"https://api.dictionaryapi.dev/api/v2/entries/en/"+url.PathEscape(word),
		nil,
	)
	if err != nil {
		return "", "", "", ""
	}
	resp, err := s.http.Do(req)
	if err != nil {
		return "", "", "", ""
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return "", "", "", ""
	}
	var items []struct {
		Phonetic  string `json:"phonetic"`
		Phonetics []struct {
			Text string `json:"text"`
		} `json:"phonetics"`
		Meanings []struct {
			PartOfSpeech string `json:"partOfSpeech"`
			Definitions  []struct {
				Definition string `json:"definition"`
				Example    string `json:"example"`
			} `json:"definitions"`
		} `json:"meanings"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&items); err != nil || len(items) == 0 {
		return "", "", "", ""
	}
	phonetic = items[0].Phonetic
	if phonetic == "" {
		for _, p := range items[0].Phonetics {
			if p.Text != "" {
				phonetic = p.Text
				break
			}
		}
	}
	if len(items[0].Meanings) > 0 {
		m := items[0].Meanings[0]
		pos = m.PartOfSpeech
		if len(m.Definitions) > 0 {
			def = m.Definitions[0].Definition
			example = m.Definitions[0].Example
		}
	}
	return pos, phonetic, def, example
}
