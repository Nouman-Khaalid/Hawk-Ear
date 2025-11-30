"""
Integrated Audio Analysis - Module 1 + Module 2
===============================================
Complete audio analysis combining Speaker Diarization and Audio Segmentation.

Module 1 (Diarization): WHO spoke WHEN?
Module 2 (Segmentation): WHAT type? Which GENDER?

Usage:
    python test_both_modules.py [audio_file_path]
    
    If no file path provided, defaults to: test_audio/ampme.wav

Author: Muhammad Nouman (FA22-BDS-028)
Project: Hawk-Ear FYP - COMSATS University Islamabad
"""

import sys
import json
from pathlib import Path
from datetime import datetime
from typing import List, Dict, Any, Tuple

# Add backend to path
backend_root = Path(__file__).parent / "Backend"
sys.path.insert(0, str(backend_root))

from app.utils.logger import setup_logger
from app.services.diarization import DiarizationService
from app.services.segmentation import SegmentationService

# Setup logging
logger = setup_logger("integrated-analysis", level="INFO")


def print_header(title: str, width: int = 80):
    """Print a formatted header."""
    print("\n" + "=" * width)
    print(f" {title}")
    print("=" * width + "\n")


def print_section(title: str, width: int = 80):
    """Print a section separator."""
    print("\n" + "-" * width)
    print(f" {title}")
    print("-" * width)


def check_segment_overlap(seg1_start: float, seg1_end: float, 
                         seg2_start: float, seg2_end: float) -> Tuple[bool, float]:
    """
    Check if two segments overlap and calculate overlap duration.
    
    Args:
        seg1_start, seg1_end: First segment boundaries
        seg2_start, seg2_end: Second segment boundaries
        
    Returns:
        Tuple of (has_overlap, overlap_duration)
    """
    overlap_start = max(seg1_start, seg2_start)
    overlap_end = min(seg1_end, seg2_end)
    
    if overlap_start < overlap_end:
        return True, overlap_end - overlap_start
    return False, 0.0


def match_segments(diarization_segments: List[Any], 
                  segmentation_segments: List[Any]) -> List[Dict[str, Any]]:
    """
    Match diarization and segmentation segments by timestamp overlap.
    
    Args:
        diarization_segments: List of speaker segments from Module 1
        segmentation_segments: List of audio segments from Module 2
        
    Returns:
        List of integrated segment dictionaries
    """
    integrated_results = []
    
    for diar_seg in diarization_segments:
        diar_start = diar_seg['start_time']
        diar_end = diar_seg['end_time']
        speaker_id = diar_seg['speaker_id']
        
        # Find best matching segmentation segment(s)
        best_match = None
        best_overlap = 0.0
        
        for seg_seg in segmentation_segments:
            seg_start = seg_seg['start']
            seg_end = seg_seg['end']
            
            has_overlap, overlap_duration = check_segment_overlap(
                diar_start, diar_end, seg_start, seg_end
            )
            
            if has_overlap and overlap_duration > best_overlap:
                best_overlap = overlap_duration
                best_match = seg_seg
        
        # Create integrated result
        integrated_segment = {
            'start_time': diar_start,
            'end_time': diar_end,
            'duration': diar_end - diar_start,
            'speaker_id': speaker_id,
            'audio_type': best_match['audio_type'] if best_match else 'unknown',
            'gender': best_match.get('gender') if best_match else None,
            'confidence': best_match['confidence'] if best_match else 0.0,
            'overlap_ratio': best_overlap / (diar_end - diar_start) if best_match else 0.0
        }
        
        integrated_results.append(integrated_segment)
    
    return integrated_results


def display_module1_results(diarization_result):
    """Display Module 1 (Diarization) results."""
    print_section("MODULE 1: SPEAKER DIARIZATION (WHO SPOKE WHEN?)")
    
    print(f"\nAudio Duration: {diarization_result['duration']:.2f} seconds")
    print(f"Number of Speakers: {diarization_result['num_speakers']}")
    print(f"Total Segments: {len(diarization_result['segments'])}")
    print(f"Speaker Transitions: {len(diarization_result['speaker_transitions'])}")
    
    # Speaker statistics
    speaker_times = {}
    for seg in diarization_result['segments']:
        duration = seg['end_time'] - seg['start_time']
        speaker_times[seg['speaker_id']] = speaker_times.get(seg['speaker_id'], 0) + duration
    
    print("\nSpeaker Talk Time:")
    for speaker, duration in sorted(speaker_times.items()):
        percentage = (duration / diarization_result['duration']) * 100
        print(f"  {speaker}: {duration:>6.2f}s ({percentage:>5.1f}%)")
    
    # Show first few segments
    print(f"\nFirst {min(5, len(diarization_result['segments']))} Segments:")
    print(f"{'Speaker':<12} {'Start':<8} {'End':<8} {'Duration':<9}")
    print("-" * 40)
    
    for seg in diarization_result['segments'][:5]:
        duration = seg['end_time'] - seg['start_time']
        print(f"{seg['speaker_id']:<12} {seg['start_time']:<8.2f} {seg['end_time']:<8.2f} {duration:<9.2f}")
    
    if len(diarization_result['segments']) > 5:
        print(f"... and {len(diarization_result['segments']) - 5} more segments")


def display_module2_results(segmentation_result):
    """Display Module 2 (Segmentation) results."""
    print_section("MODULE 2: AUDIO SEGMENTATION (GENDER & AUDIO TYPE)")
    
    segments = segmentation_result['segments']
    
    print(f"\nAudio Duration: {segmentation_result['duration']:.2f} seconds")
    print(f"Total Segments: {len(segments)}")
    
    # Count by type
    type_counts = {}
    type_durations = {}
    for seg in segments:
        seg_type = seg['audio_type']
        seg_duration = seg['end'] - seg['start']
        type_counts[seg_type] = type_counts.get(seg_type, 0) + 1
        type_durations[seg_type] = type_durations.get(seg_type, 0) + seg_duration
    
    print("\nAudio Type Distribution:")
    for audio_type, count in sorted(type_counts.items()):
        duration = type_durations[audio_type]
        percentage = (duration / segmentation_result['duration']) * 100
        print(f"  {audio_type.capitalize():<10}: {count:>3} segments  ({duration:>6.2f}s - {percentage:>5.1f}%)")
    
    # Gender distribution (speech only)
    speech_segments = [s for s in segments if s['audio_type'] == 'speech']
    if speech_segments:
        gender_counts = {}
        gender_durations = {}
        for seg in speech_segments:
            if seg.get('gender'):
                gender = seg['gender']
                seg_duration = seg['end'] - seg['start']
                gender_counts[gender] = gender_counts.get(gender, 0) + 1
                gender_durations[gender] = gender_durations.get(gender, 0) + seg_duration
        
        total_speech_duration = sum(s['end'] - s['start'] for s in speech_segments)
        
        print("\nGender Distribution (Speech Only):")
        for gender, count in sorted(gender_counts.items()):
            duration = gender_durations[gender]
            percentage = (duration / total_speech_duration) * 100 if total_speech_duration > 0 else 0
            print(f"  {gender.capitalize():<10}: {count:>3} segments  ({duration:>6.2f}s - {percentage:>5.1f}%)")


def display_integrated_results(integrated_segments: List[Dict[str, Any]]):
    """Display integrated results combining both modules."""
    print_section("INTEGRATED ANALYSIS: COMPLETE AUDIO PROFILE")
    
    print(f"\nTotal Integrated Segments: {len(integrated_segments)}")
    
    # Build comprehensive statistics
    speaker_profiles = {}
    
    for seg in integrated_segments:
        speaker = seg['speaker_id']
        
        if speaker not in speaker_profiles:
            speaker_profiles[speaker] = {
                'total_time': 0,
                'speech_time': 0,
                'music_time': 0,
                'noise_time': 0,
                'silence_time': 0,
                'male_time': 0,
                'female_time': 0,
                'segments': 0
            }
        
        profile = speaker_profiles[speaker]
        duration = seg['duration']
        
        profile['total_time'] += duration
        profile['segments'] += 1
        
        # Count by audio type
        audio_type = seg['audio_type']
        if audio_type == 'speech':
            profile['speech_time'] += duration
        elif audio_type == 'music':
            profile['music_time'] += duration
        elif audio_type == 'noise':
            profile['noise_time'] += duration
        elif audio_type == 'silence':
            profile['silence_time'] += duration
        
        # Count by gender
        if seg['gender'] == 'male':
            profile['male_time'] += duration
        elif seg['gender'] == 'female':
            profile['female_time'] += duration
    
    # Display speaker profiles
    print("\n" + "━" * 80)
    print(" SPEAKER PROFILES")
    print("━" * 80)
    
    for speaker, profile in sorted(speaker_profiles.items()):
        print(f"\n{speaker}:")
        print(f"  Total Time: {profile['total_time']:.2f}s ({profile['segments']} segments)")
        
        if profile['speech_time'] > 0:
            print(f"  Speech: {profile['speech_time']:.2f}s")
            
            if profile['male_time'] > 0:
                pct = (profile['male_time'] / profile['speech_time']) * 100
                print(f"    └─ Male voice: {profile['male_time']:.2f}s ({pct:.1f}%)")
            
            if profile['female_time'] > 0:
                pct = (profile['female_time'] / profile['speech_time']) * 100
                print(f"    └─ Female voice: {profile['female_time']:.2f}s ({pct:.1f}%)")
        
        if profile['music_time'] > 0:
            print(f"  Music: {profile['music_time']:.2f}s")
        
        if profile['noise_time'] > 0:
            print(f"  Noise: {profile['noise_time']:.2f}s")
        
        if profile['silence_time'] > 0:
            print(f"  Silence: {profile['silence_time']:.2f}s")
    
    # Display detailed segment table
    print("\n" + "━" * 80)
    print(" DETAILED SEGMENT BREAKDOWN")
    print("━" * 80)
    
    print(f"\n{'#':<4} {'Speaker':<12} {'Start':<7} {'End':<7} {'Type':<9} {'Gender':<8} {'Conf':<6}")
    print("-" * 80)
    
    for i, seg in enumerate(integrated_segments[:20], 1):
        gender_str = seg['gender'] if seg['gender'] else 'N/A'
        print(f"{i:<4} {seg['speaker_id']:<12} {seg['start_time']:<7.2f} {seg['end_time']:<7.2f} "
              f"{seg['audio_type']:<9} {gender_str:<8} {seg['confidence']:<6.2f}")
    
    if len(integrated_segments) > 20:
        print(f"\n... and {len(integrated_segments) - 20} more segments")


def display_visual_timeline(integrated_segments: List[Dict[str, Any]], width: int = 70):
    """Display visual timeline of integrated analysis."""
    print_section("VISUAL TIMELINE")
    
    if not integrated_segments:
        print("No segments to display")
        return
    
    total_duration = max(seg['end_time'] for seg in integrated_segments)
    
    # Create timeline by speaker
    speakers = sorted(set(seg['speaker_id'] for seg in integrated_segments))
    
    print("\nLegend:")
    print("  S=Speech(Male)  s=Speech(Female)  M=Music  N=Noise  ·=Silence  ?=Unknown")
    print(f"\n0s{' ' * (width - 10)}{total_duration:.1f}s")
    
    for speaker in speakers:
        speaker_segments = [s for s in integrated_segments if s['speaker_id'] == speaker]
        
        # Build timeline string
        timeline = [' '] * width
        
        for seg in speaker_segments:
            start_pos = int((seg['start_time'] / total_duration) * width)
            end_pos = int((seg['end_time'] / total_duration) * width)
            
            # Choose symbol
            if seg['audio_type'] == 'speech':
                symbol = 'S' if seg['gender'] == 'male' else 's' if seg['gender'] == 'female' else 'o'
            elif seg['audio_type'] == 'music':
                symbol = 'M'
            elif seg['audio_type'] == 'noise':
                symbol = 'N'
            elif seg['audio_type'] == 'silence':
                symbol = '·'
            else:
                symbol = '?'
            
            for pos in range(start_pos, min(end_pos + 1, width)):
                timeline[pos] = symbol
        
        timeline_str = "".join(timeline)
        print(f"{speaker:<12} |{timeline_str}|")


def save_integrated_results(integrated_segments: List[Dict[str, Any]], 
                           output_path: Path,
                           diarization_result,
                           segmentation_result):
    """Save integrated results to JSON file."""
    try:
        output_data = {
            'timestamp': datetime.now().isoformat(),
            'audio_duration': diarization_result['duration'],
            'num_speakers': diarization_result['num_speakers'],
            'total_segments': len(integrated_segments),
            'module1_metadata': diarization_result['metadata'],
            'module2_metadata': segmentation_result['metadata'],
            'integrated_segments': integrated_segments,
            'analysis_version': '1.0'
        }
        
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(output_data, f, indent=2, ensure_ascii=False)
        
        logger.info(f"Integrated results saved to: {output_path}")
        print(f"\n[OK] Integrated results saved to: {output_path}")
        
    except Exception as e:
        logger.error(f"Failed to save results: {str(e)}")
        print(f"\n[ERROR] Failed to save results: {str(e)}")


def run_integrated_analysis(audio_path: Path):
    """
    Run complete integrated analysis using both modules.
    
    Args:
        audio_path: Path to audio file
    """
    print_header("HAWK-EAR INTEGRATED AUDIO ANALYSIS")
    print_header("Module 1 (Diarization) + Module 2 (Segmentation)", width=80)
    
    # Verify file exists
    if not audio_path.exists():
        print(f"[ERROR] Audio file not found: {audio_path}")
        logger.error(f"Audio file not found: {audio_path}")
        return None, None, None
    
    print(f"Audio File: {audio_path}")
    print(f"File Size: {audio_path.stat().st_size / 1024:.2f} KB")
    
    try:
        # ============================================================
        # STEP 1: Run Module 1 (Diarization)
        # ============================================================
        print_header("STEP 1: RUNNING MODULE 1 (DIARIZATION)")
        print("Identifying WHO spoke WHEN...\n")
        
        logger.info("Initializing DiarizationService...")
        diarization_service = DiarizationService()
        logger.info("Loading diarization model...")
        diarization_service.load_model()
        logger.info("Model loaded successfully")
        
        logger.info("Running speaker diarization...")
        diarization_result = diarization_service.process_audio(str(audio_path))
        
        # Convert result to dict if it's an object
        if hasattr(diarization_result, 'to_dict'):
            diarization_result = diarization_result.to_dict()
        
        print("[OK] Diarization complete!")
        display_module1_results(diarization_result)
        
        # ============================================================
        # STEP 2: Run Module 2 (Segmentation)
        # ============================================================
        print_header("STEP 2: RUNNING MODULE 2 (SEGMENTATION)")
        print("Identifying WHAT type and WHICH gender...\n")
        
        logger.info("Initializing SegmentationService...")
        segmentation_service = SegmentationService(sample_rate=16000)
        
        logger.info("Running audio segmentation...")
        # Use diarization segments for segmentation
        segmentation_result = segmentation_service.process_audio(
            str(audio_path),
            diarization_segments=[{
                'start_time': seg['start_time'],
                'end_time': seg['end_time'],
                'speaker_id': seg['speaker_id']
            } for seg in diarization_result['segments']]
        )
        
        # Convert result to dict if it's an object
        if hasattr(segmentation_result, 'to_dict'):
            segmentation_result = segmentation_result.to_dict()
        
        print("[OK] Segmentation complete!")
        display_module2_results(segmentation_result)
        
        # ============================================================
        # STEP 3: Integrate Results
        # ============================================================
        print_header("STEP 3: INTEGRATING RESULTS")
        print("Matching segments by timestamp overlap...\n")
        
        logger.info("Matching diarization and segmentation segments...")
        integrated_segments = match_segments(
            diarization_result['segments'],
            segmentation_result['segments']
        )
        
        print(f"[OK] Matched {len(integrated_segments)} segments!")
        
        # ============================================================
        # STEP 4: Display Integrated Results
        # ============================================================
        display_integrated_results(integrated_segments)
        display_visual_timeline(integrated_segments)
        
        return diarization_result, segmentation_result, integrated_segments
        
    except Exception as e:
        logger.error(f"Analysis failed: {str(e)}", exc_info=True)
        print(f"\n[ERROR] Analysis failed: {str(e)}")
        return None, None, None


def main():
    """Main function."""
    
    # Get audio file path
    if len(sys.argv) > 1:
        audio_path = Path(sys.argv[1])
    else:
        audio_path = Path("test_audio/ampme.wav")
        print(f"[INFO] No file path provided. Using default: {audio_path}")
    
    # Convert to absolute path
    if not audio_path.is_absolute():
        audio_path = Path.cwd() / audio_path
    
    # Run integrated analysis
    diar_result, seg_result, integrated = run_integrated_analysis(audio_path)
    
    if diar_result and seg_result and integrated:
        # Save results
        output_path = Path("integrated_analysis_output.json")
        save_integrated_results(integrated, output_path, diar_result, seg_result)
        
        print_header("ANALYSIS COMPLETE")
        print("Summary:")
        print(f"  • Identified {diar_result['num_speakers']} speakers")
        print(f"  • Processed {len(integrated)} segments")
        print(f"  • Total duration: {diar_result['duration']:.2f} seconds")
        print(f"  • Module 1 processing: {diar_result['metadata'].get('processing_time', 0):.2f}s")
        print(f"  • Module 2 processing: {seg_result['metadata'].get('processing_time', 0):.2f}s")
        
        print("\nOutput Files:")
        print(f"  • {output_path} - Integrated analysis results")
        
        print("\nNext Steps:")
        print("  1. Review the integrated analysis above")
        print("  2. Check integrated_analysis_output.json for full details")
        print("  3. Use this data for Module 3 (Transcription)")
        print("  4. Feed into Module 6 (Alert System)")
        
    else:
        print_header("ANALYSIS FAILED")
        print("Please check the error messages above and try again.")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n[WARN] Analysis interrupted by user")
        logger.warning("Analysis interrupted by user")
    except Exception as e:
        logger.error(f"Fatal error: {str(e)}", exc_info=True)
        print(f"\n[ERROR] Fatal error: {str(e)}")
        sys.exit(1)
