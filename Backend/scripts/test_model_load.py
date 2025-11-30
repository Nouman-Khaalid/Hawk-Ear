#!/usr/bin/env python3
"""
Hawk-Ear Model Loading Test
============================
Quick test to verify the diarization model loads correctly.

Run with: python Backend/scripts/test_model_load.py
"""

import sys
import time
from pathlib import Path

# Add backend to path
SCRIPT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPT_DIR.parent
sys.path.insert(0, str(BACKEND_DIR))


def main():
    """Test model loading."""
    print("\n" + "=" * 60)
    print("  HAWK-EAR MODEL LOADING TEST")
    print("=" * 60 + "\n")

    # Step 1: Import service
    print("[1/4] Importing DiarizationService...")
    try:
        from app.services.diarization import DiarizationService
        print("      OK - Service imported successfully")
    except ImportError as e:
        print(f"      FAIL - Import error: {e}")
        return 1

    # Step 2: Find model file
    print("\n[2/4] Locating model file...")
    model_dir = BACKEND_DIR / "models" / "diarization"
    ckpt_files = list(model_dir.glob("*.ckpt")) if model_dir.exists() else []

    if not ckpt_files:
        print(f"      FAIL - No .ckpt files found in {model_dir}")
        return 1

    model_path = ckpt_files[0]
    size_mb = model_path.stat().st_size / (1024 * 1024)
    print(f"      OK - Found: {model_path.name} ({size_mb:.2f} MB)")

    # Step 3: Initialize service
    print("\n[3/4] Initializing DiarizationService...")
    try:
        service = DiarizationService(model_path=str(model_path))
        print("      OK - Service initialized")
        print(f"      Model path: {service.model_path}")
    except Exception as e:
        print(f"      FAIL - Initialization error: {e}")
        return 1

    # Step 4: Load model
    print("\n[4/4] Loading model...")
    start_time = time.time()

    try:
        success = service.load_model()
        load_time = (time.time() - start_time) * 1000

        if success:
            print(f"      OK - Model loaded in {load_time:.2f}ms")
            print(f"      Is loaded: {service.is_loaded}")

            # Get model info
            info = service.get_model_info()
            print("\n" + "-" * 40)
            print("  MODEL INFORMATION")
            print("-" * 40)
            print(f"  Name: {info['model']['name']}")
            print(f"  Version: {info['model']['version']}")
            print(f"  DER: {info['model']['der']*100:.2f}%")
            print(f"  Architecture: {info['model']['architecture']}")
            print(f"  Device: {info['service']['device']}")
            print(f"  Has Pipeline: {info['service']['has_pipeline']}")
            print(f"  Has Inference: {info['service'].get('has_inference', False)}")
            print(f"  Has Segmentation Model: {info['service'].get('has_segmentation_model', False)}")

            # Unload
            service.unload_model()
            print("\n      Model unloaded successfully")

        else:
            print("      FAIL - Model loading returned False")
            return 1

    except ImportError as e:
        print(f"\n      WARNING - Missing dependencies: {e}")
        print("      Please install: pip install -r requirements.txt")
        return 2

    except Exception as e:
        print(f"      FAIL - Loading error: {e}")

        # Check for common issues
        if "401" in str(e) or "authentication" in str(e).lower():
            print("\n      HINT: HuggingFace authentication may be required.")
            print("      Set HF_AUTH_TOKEN environment variable or run:")
            print("      huggingface-cli login")

        return 1

    # Success
    print("\n" + "=" * 60)
    print("  MODEL LOADING TEST: PASSED")
    print("=" * 60 + "\n")

    return 0


if __name__ == "__main__":
    sys.exit(main())
