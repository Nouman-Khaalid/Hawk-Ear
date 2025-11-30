#!/usr/bin/env python3
"""
Hawk-Ear Setup Verification Script
===================================
Verifies that all required components are in place before running the diarization module.

Run with: python Backend/scripts/verify_setup.py
"""

import sys
import os
from pathlib import Path

# Add parent directory to path for imports
SCRIPT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPT_DIR.parent
PROJECT_DIR = BACKEND_DIR.parent
sys.path.insert(0, str(BACKEND_DIR))


def print_header():
    """Print verification header."""
    print("\n" + "=" * 60)
    print("  HAWK-EAR SETUP VERIFICATION")
    print("  Module 1: Speaker Diarization")
    print("=" * 60 + "\n")


def check_python_version() -> bool:
    """Check Python version is 3.10+."""
    version = sys.version_info
    version_str = f"{version.major}.{version.minor}.{version.micro}"

    if version.major >= 3 and version.minor >= 10:
        print(f"[PASS] Python version: {version_str}")
        return True
    else:
        print(f"[FAIL] Python version: {version_str} (requires 3.10+)")
        return False


def check_model_file() -> bool:
    """Check if the trained model file exists."""
    model_dir = BACKEND_DIR / "models" / "diarization"

    # Look for the checkpoint file
    ckpt_files = list(model_dir.glob("*.ckpt")) if model_dir.exists() else []

    if ckpt_files:
        for ckpt in ckpt_files:
            size_mb = ckpt.stat().st_size / (1024 * 1024)
            print(f"[PASS] Model file found: {ckpt.name} ({size_mb:.2f} MB)")
        return True
    else:
        print(f"[FAIL] No .ckpt model file found in: {model_dir}")
        print("       Expected: hawk-ear-diarization-epoch=06*.ckpt")
        return False


def check_required_folders() -> bool:
    """Check all required folders exist."""
    required_folders = [
        BACKEND_DIR / "app",
        BACKEND_DIR / "app" / "services",
        BACKEND_DIR / "app" / "api",
        BACKEND_DIR / "app" / "core",
        BACKEND_DIR / "app" / "db",
        BACKEND_DIR / "app" / "schemas",
        BACKEND_DIR / "app" / "utils",
        BACKEND_DIR / "models",
        BACKEND_DIR / "models" / "diarization",
        BACKEND_DIR / "scripts",
        BACKEND_DIR / "tests",
    ]

    all_exist = True
    for folder in required_folders:
        if folder.exists():
            print(f"[PASS] Folder exists: {folder.relative_to(PROJECT_DIR)}")
        else:
            print(f"[FAIL] Folder missing: {folder.relative_to(PROJECT_DIR)}")
            all_exist = False

    return all_exist


def check_required_files() -> bool:
    """Check key files exist."""
    required_files = [
        (BACKEND_DIR / "app" / "__init__.py", "App init file"),
        (BACKEND_DIR / "app" / "services" / "diarization.py", "Diarization service"),
        (BACKEND_DIR / "main.py", "FastAPI main entry"),
    ]

    all_exist = True
    for file_path, description in required_files:
        if file_path.exists():
            size = file_path.stat().st_size
            status = "empty" if size < 10 else f"{size} bytes"
            print(f"[PASS] {description}: exists ({status})")
        else:
            print(f"[FAIL] {description}: missing at {file_path.relative_to(PROJECT_DIR)}")
            all_exist = False

    return all_exist


def check_dependencies() -> dict:
    """Check if key Python packages are installed."""
    packages = {
        "torch": "PyTorch (Deep Learning)",
        "torchaudio": "TorchAudio (Audio Processing)",
        "pyannote.audio": "Pyannote Audio (Diarization)",
        "librosa": "Librosa (Audio Analysis)",
        "soundfile": "SoundFile (Audio I/O)",
        "numpy": "NumPy (Numerical Computing)",
        "fastapi": "FastAPI (Web Framework)",
        "pydantic": "Pydantic (Data Validation)",
    }

    results = {}
    print("\nDependency Check:")
    print("-" * 40)

    for package, description in packages.items():
        try:
            if package == "pyannote.audio":
                import pyannote.audio
                version = getattr(pyannote.audio, "__version__", "installed")
            else:
                module = __import__(package.split(".")[0])
                version = getattr(module, "__version__", "installed")
            print(f"[PASS] {description}: {version}")
            results[package] = True
        except ImportError:
            print(f"[FAIL] {description}: NOT INSTALLED")
            results[package] = False

    return results


def check_gpu_availability() -> bool:
    """Check if GPU/CUDA is available (optional but helpful)."""
    try:
        import torch
        if torch.cuda.is_available():
            gpu_name = torch.cuda.get_device_name(0)
            print(f"[INFO] GPU available: {gpu_name}")
            return True
        else:
            print("[INFO] GPU not available - will use CPU (this is fine for inference)")
            return False
    except Exception as e:
        print(f"[INFO] Could not check GPU: {e}")
        return False


def get_model_info() -> dict:
    """Try to load model checkpoint and get info."""
    model_dir = BACKEND_DIR / "models" / "diarization"
    ckpt_files = list(model_dir.glob("*.ckpt")) if model_dir.exists() else []

    if not ckpt_files:
        return {"error": "No checkpoint file found"}

    try:
        import torch
        ckpt_path = ckpt_files[0]

        print(f"\nModel Analysis:")
        print("-" * 40)
        print(f"Loading checkpoint: {ckpt_path.name}...")

        # Load checkpoint with map_location to CPU
        checkpoint = torch.load(ckpt_path, map_location="cpu", weights_only=False)

        print(f"[PASS] Checkpoint loaded successfully!")
        print(f"       Keys in checkpoint: {list(checkpoint.keys())}")

        # Check for common checkpoint keys
        if "state_dict" in checkpoint:
            state_dict = checkpoint["state_dict"]
            num_params = sum(p.numel() for p in state_dict.values() if hasattr(p, "numel"))
            print(f"       Parameters in state_dict: {num_params:,}")

        if "hyper_parameters" in checkpoint:
            print(f"       Hyper parameters: {list(checkpoint['hyper_parameters'].keys())}")

        if "epoch" in checkpoint:
            print(f"       Saved at epoch: {checkpoint['epoch']}")

        return {"success": True, "keys": list(checkpoint.keys())}

    except Exception as e:
        print(f"[WARN] Could not analyze checkpoint: {e}")
        return {"error": str(e)}


def main():
    """Run all verification checks."""
    print_header()

    results = {
        "python_version": check_python_version(),
        "model_file": check_model_file(),
        "folders": check_required_folders(),
        "files": check_required_files(),
    }

    # Check dependencies
    dep_results = check_dependencies()
    results["dependencies"] = all(dep_results.values())

    # Check GPU (informational only)
    check_gpu_availability()

    # Analyze model if torch is available
    if dep_results.get("torch", False):
        get_model_info()

    # Summary
    print("\n" + "=" * 60)
    print("  VERIFICATION SUMMARY")
    print("=" * 60)

    all_passed = True
    critical_checks = ["python_version", "model_file", "folders", "files"]

    for check, passed in results.items():
        status = "PASS" if passed else "FAIL"
        critical = "(CRITICAL)" if check in critical_checks and not passed else ""
        print(f"  {check}: {status} {critical}")
        if check in critical_checks and not passed:
            all_passed = False

    print("\n" + "-" * 60)

    if all_passed:
        print("  STATUS: ALL CRITICAL CHECKS PASSED!")
        print("  Ready to proceed with diarization implementation.")
        print("-" * 60 + "\n")
        return 0
    else:
        print("  STATUS: SOME CHECKS FAILED")
        print("  Please fix the issues above before proceeding.")
        print("-" * 60 + "\n")
        return 1


if __name__ == "__main__":
    sys.exit(main())
