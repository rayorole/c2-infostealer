package collect

import (
	"errors"
	"unsafe"

	"golang.org/x/sys/windows"
)

type blob struct {
	cbData uint32
	pbData *byte
}

var (
	modCrypt32    = windows.NewLazySystemDLL("crypt32.dll")
	modKernel32   = windows.NewLazySystemDLL("kernel32.dll")
	procUnprotect = modCrypt32.NewProc("CryptUnprotectData")
	procLocalFree = modKernel32.NewProc("LocalFree")
)

// dpapiUnprotect decrypts a DPAPI blob for the current user, optionally with entropy.
func dpapiUnprotect(data, entropy []byte) ([]byte, error) {
	if len(data) == 0 {
		return nil, errors.New("empty dpapi blob")
	}
	var in, ent blob
	in.cbData = uint32(len(data))
	in.pbData = &data[0]
	var entPtr *blob
	if len(entropy) > 0 {
		ent.cbData = uint32(len(entropy))
		ent.pbData = &entropy[0]
		entPtr = &ent
	}
	var out blob
	r, _, err := procUnprotect.Call(
		uintptr(unsafe.Pointer(&in)), 0,
		uintptr(unsafe.Pointer(entPtr)), 0, 0, 0,
		uintptr(unsafe.Pointer(&out)),
	)
	if r == 0 {
		return nil, err
	}
	defer procLocalFree.Call(uintptr(unsafe.Pointer(out.pbData)))
	pt := make([]byte, out.cbData)
	copy(pt, unsafe.Slice(out.pbData, out.cbData))
	return pt, nil
}
