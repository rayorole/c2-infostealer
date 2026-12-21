package protocol

// SysInfo is the host fingerprint reported on every beacon.
type SysInfo struct {
	Host     string   `json:"host"`
	User     string   `json:"user"`
	Domain   string   `json:"domain,omitempty"`
	OS       string   `json:"os"`
	Arch     string   `json:"arch"`
	IPs      []string `json:"ips"`
	Interval int      `json:"interval"`
	Version  string   `json:"version,omitempty"`
}

type BeaconRequest struct {
	ID   string  `json:"id"`
	Info SysInfo `json:"info"`
}

type Command struct {
	ID   int64  `json:"id"`
	Kind string `json:"kind"`
	Args string `json:"args"`
}

type BeaconResponse struct {
	Commands []Command `json:"commands"`
	Sleep    int       `json:"sleep"`
}

type Result struct {
	Agent    string `json:"agent"`
	ID       int64  `json:"id"`
	Status   string `json:"status"`
	Output   string `json:"output"`
	ExitCode int    `json:"exit_code,omitempty"`
}

// LootMeta accompanies every uploaded artifact.
type LootMeta struct {
	Agent  string `json:"agent"`
	Path   string `json:"path"`
	Kind   string `json:"kind"`
	Host   string `json:"host"`
	Size   int64  `json:"size"`
	SHA256 string `json:"sha256"`
}

type Agent struct {
	ID        string    `json:"id"`
	Info      SysInfo   `json:"info"`
	FirstSeen int64     `json:"first_seen"`
	LastSeen  int64     `json:"last_seen"`
	Online    bool      `json:"online"`
	Sleep     int       `json:"sleep"`
	Pending   []Command `json:"-"`
}

type Loot struct {
	ID     int64  `json:"id"`
	Agent  string `json:"agent"`
	Path   string `json:"path"`
	Kind   string `json:"kind"`
	Size   int64  `json:"size"`
	SHA256 string `json:"sha256"`
	TS     int64  `json:"ts"`
}

type CommandLog struct {
	ID          int64  `json:"id"`
	Agent       string `json:"agent"`
	Kind        string `json:"kind"`
	Args        string `json:"args"`
	Status      string `json:"status"`
	Output      string `json:"output"`
	TS          int64  `json:"ts"`
	Attempts    int    `json:"attempts,omitempty"`
	DeliveredAt int64  `json:"delivered_at,omitempty"`
	ExitCode    int    `json:"exit_code,omitempty"`
}
