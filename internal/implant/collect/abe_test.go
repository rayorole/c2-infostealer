package collect

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

// TestBraveKey unwraps the app-bound key. It passes only when the caller path
// satisfies the elevation service's caller validation, i.e. a Program Files
// binary, so it skips instead of failing on a temp-dir test binary.
func TestBraveKey(t *testing.T) {
	base := filepath.Join(os.Getenv("LOCALAPPDATA"), "BraveSoftware", "Brave-Browser", "User Data")
	raw, err := os.ReadFile(filepath.Join(base, "Local State"))
	if err != nil {
		t.Skip("brave not installed")
	}
	var ls struct {
		OSCrypt struct {
			AppBoundKey string `json:"app_bound_encrypted_key"`
		} `json:"os_crypt"`
	}
	if json.Unmarshal(raw, &ls) != nil || ls.OSCrypt.AppBoundKey == "" {
		t.Skip("no app-bound key")
	}
	key, err := decryptABEKey(ls.OSCrypt.AppBoundKey, braveABE)
	if err != nil {
		t.Skipf("caller validation or service unavailable: %v", err)
	}
	if len(key) != 32 {
		t.Fatalf("expected 32-byte key, got %d", len(key))
	}
}
