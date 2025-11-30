"""Quick verification script for Module 5 setup."""
import sys
from pathlib import Path

# Add project root to path
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root))

print("=" * 60)
print("Module 5 (Transcription) - Setup Verification")
print("=" * 60)

# Check 1: Import transcription service
print("\n[1/4] Checking transcription service import...")
try:
    from Backend.app.services.transcription import TranscriptionService
    print("  ✓ TranscriptionService imported successfully")
except Exception as e:
    print(f"  ✗ Failed to import: {e}")
    sys.exit(1)

# Check 2: Whisper availability
print("\n[2/4] Checking Whisper installation...")
try:
    import whisper
    models = whisper.available_models()
    print(f"  ✓ Whisper installed with {len(models)} models available")
    print(f"    Available: {', '.join(models[:5])}...")
except Exception as e:
    print(f"  ✗ Whisper not available: {e}")
    sys.exit(1)

# Check 3: Initialize service
print("\n[3/4] Initializing transcription service...")
try:
    service = TranscriptionService(model_size="tiny")
    print(f"  ✓ Service initialized: model=tiny, device={service.device}")
except Exception as e:
    print(f"  ✗ Initialization failed: {e}")
    sys.exit(1)

# Check 4: Load model
print("\n[4/4] Loading Whisper model (tiny)...")
try:
    service.load_model()
    print("  ✓ Model loaded successfully!")
except Exception as e:
    print(f"  ✗ Model loading failed: {e}")
    sys.exit(1)

# Summary
print("\n" + "=" * 60)
print("✓✓✓ Module 5 is READY TO USE! ✓✓✓")
print("=" * 60)
print("\nNext steps:")
print("  1. Process audio: python Backend/scripts/process_transcription.py audio.wav")
print("  2. Run full tests: python Backend/scripts/test_transcription.py")
print("  3. Check docs: Backend/MODULE_5_QUICKSTART.md")
