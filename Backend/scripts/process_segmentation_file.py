"""
Process Audio File with Segmentation
====================================
Analyze audio files for gender detection and audio type classification.

Usage:
    python Backend/scripts/process_segmentation_file.py [audio_file_path]
    
    If no file path provided, defaults to: test_audio/ampme.wav

Author: Muhammad Nouman (FA22-BDS-028)
Project: Hawk-Ear FYP - COMSATS University Islamabad
"""

import sys
import json
from pathlib import Path
from datetime import datetime

# Add backend to path
backend_root = Path(__file__).parent.parent
sys.path.insert(0, str(backend_root))

from app.utils.logger import setup_logger
from app.services.segmentation import SegmentationService

# Setup logging
logger = setup_logger("process-segmentation", level="INFO")


def print_header(title: str):
    """Print a formatted header."""
    print("\n" + "=" * 80)
    print(f" {title}")
    print("=" * 80 + "\n")


def print_section(title: str):
    """Print a section separator."""
    print("\n" + "-" * 80)
    print(f" {title}")
    print("-" * 80)


def display_segment_details(segments, show_all: bool = True):
    """
    Display detailed information about each segment.
    
    Args:
        segments: List of AudioSegment objects
        show_all: If False, show only first 10 segments
    """
    print_section("Segment Details")
    
    segments_to_show = segments if show_all else segments[:10]
    
    print(f"\n{'#':<4} {'Start':<8} {'End':<8} {'Duration':<9} {'Type':<9} {'Gender':<8} {'Confidence':<10}")
    print("-" * 80)
    
    for i, seg in enumerate(segments_to_show, 1):
        duration = seg.end - seg.start
        gender_str = seg.gender if seg.gender else "N/A"
        
        print(f"{i:<4} {seg.start:<8.2f} {seg.end:<8.2f} {duration:<9.2f} "
              f"{seg.audio_type:<9} {gender_str:<8} {seg.confidence:<10.2f}")
    
    if not show_all and len(segments) > 10:
        print(f"\n... and {len(segments) - 10} more segments")


def display_statistics(result):
    """
    Display comprehensive statistics about the segmentation results.
    
    Args:
        result: SegmentationResult object
    """
    print_section("Analysis Summary")
    
    segments = result.segments
    
    # Basic counts
    total_segments = len(segments)
    
    # Count by audio type
    speech_segments = [s for s in segments if s.audio_type == 'speech']
    music_segments = [s for s in segments if s.audio_type == 'music']
    noise_segments = [s for s in segments if s.audio_type == 'noise']
    silence_segments = [s for s in segments if s.audio_type == 'silence']
    
    # Count by gender (speech only)
    male_segments = [s for s in speech_segments if s.gender == 'male']
    female_segments = [s for s in speech_segments if s.gender == 'female']
    unknown_gender = [s for s in speech_segments if s.gender == 'unknown']
    
    # Calculate durations
    total_duration = result.duration
    speech_duration = sum(seg.duration for seg in speech_segments)
    music_duration = sum(seg.duration for seg in music_segments)
    noise_duration = sum(seg.duration for seg in noise_segments)
    silence_duration = sum(seg.duration for seg in silence_segments)
    
    male_duration = sum(seg.duration for seg in male_segments)
    female_duration = sum(seg.duration for seg in female_segments)
    
    # Average confidence
    avg_confidence = sum(seg.confidence for seg in segments) / total_segments if total_segments > 0 else 0
    
    # Display statistics
    print(f"\nTotal Duration: {total_duration:.2f} seconds")
    print(f"Total Segments: {total_segments}")
    print(f"Average Confidence: {avg_confidence:.2f}")
    print(f"Processing Time: {result.metadata.get('processing_time', 0):.3f} seconds")
    
    print("\n" + "─" * 40)
    print(" Audio Type Breakdown")
    print("─" * 40)
    
    print(f"\nSpeech Segments:  {len(speech_segments):>3}  ({speech_duration:>6.2f}s - {speech_duration/total_duration*100:>5.1f}%)")
    print(f"Music Segments:   {len(music_segments):>3}  ({music_duration:>6.2f}s - {music_duration/total_duration*100:>5.1f}%)")
    print(f"Noise Segments:   {len(noise_segments):>3}  ({noise_duration:>6.2f}s - {noise_duration/total_duration*100:>5.1f}%)")
    print(f"Silence Segments: {len(silence_segments):>3}  ({silence_duration:>6.2f}s - {silence_duration/total_duration*100:>5.1f}%)")
    
    if speech_segments:
        print("\n" + "─" * 40)
        print(" Gender Distribution (Speech Only)")
        print("─" * 40)
        
        print(f"\nMale Voices:    {len(male_segments):>3}  ({male_duration:>6.2f}s - {male_duration/speech_duration*100:>5.1f}% of speech)")
        print(f"Female Voices:  {len(female_segments):>3}  ({female_duration:>6.2f}s - {female_duration/speech_duration*100:>5.1f}% of speech)")
        
        if unknown_gender:
            unknown_duration = sum(seg.duration for seg in unknown_gender)
            print(f"Unknown Gender: {len(unknown_gender):>3}  ({unknown_duration:>6.2f}s - {unknown_duration/speech_duration*100:>5.1f}% of speech)")


def display_timeline(segments, max_width: int = 70):
    """
    Display a visual timeline of the audio segments.
    
    Args:
        segments: List of AudioSegment objects
        max_width: Maximum width of the timeline display
    """
    if not segments:
        return
    
    print_section("Audio Timeline")
    
    # Calculate total duration
    total_duration = max(seg.end for seg in segments)
    
    # Create timeline
    timeline = []
    for seg in segments:
        start_pos = int((seg.start / total_duration) * max_width)
        end_pos = int((seg.end / total_duration) * max_width)
        width = max(1, end_pos - start_pos)
        
        # Choose symbol based on type
        symbol_map = {
            'speech': 'S',
            'music': 'M',
            'noise': 'N',
            'silence': '·'
        }
        symbol = symbol_map.get(seg.audio_type, '?')
        
        timeline.append({
            'start': start_pos,
            'width': width,
            'symbol': symbol,
            'type': seg.audio_type,
            'gender': seg.gender
        })
    
    # Print legend
    print("\nLegend: [S]=Speech  [M]=Music  [N]=Noise  [·]=Silence")
    print("Gender: (m)=Male  (f)=Female\n")
    
    # Print timeline
    print("0s" + " " * (max_width - 10) + f"{total_duration:.1f}s")
    print("|" + "-" * (max_width - 2) + "|")
    
    # Build timeline string
    timeline_str = [' '] * max_width
    for seg in timeline:
        for i in range(seg['start'], min(seg['start'] + seg['width'], max_width)):
            timeline_str[i] = seg['symbol']
    
    print("|" + "".join(timeline_str) + "|")
    print("|" + "-" * (max_width - 2) + "|")
    
    # Print gender markers for speech
    gender_str = [' '] * max_width
    for seg in timeline:
        if seg['type'] == 'speech' and seg['gender']:
            marker = 'm' if seg['gender'] == 'male' else 'f' if seg['gender'] == 'female' else '?'
            gender_str[seg['start']] = marker
    
    print(" " + "".join(gender_str))


def save_results(result, output_path: Path):
    """
    Save segmentation results to JSON file.
    
    Args:
        result: SegmentationResult object
        output_path: Path to save JSON file
    """
    try:
        # Ensure directory exists
        output_path.parent.mkdir(parents=True, exist_ok=True)
        
        # Convert to dictionary and save
        output_data = result.to_dict()
        
        # Add generation metadata
        output_data['generated_at'] = datetime.now().isoformat()
        output_data['script_version'] = '1.0'
        
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(output_data, f, indent=2, ensure_ascii=False)
        
        logger.info(f"Results saved to: {output_path}")
        print(f"\n[OK] Results saved to: {output_path}")
        
    except Exception as e:
        logger.error(f"Failed to save results: {str(e)}")
        print(f"\n[ERROR] Failed to save results: {str(e)}")


def process_audio_file(audio_path: Path, segment_duration: float = 2.0):
    """
    Process an audio file with segmentation analysis.
    
    Args:
        audio_path: Path to audio file
        segment_duration: Duration of segments in seconds (default: 2.0)
    """
    print_header("HAWK-EAR AUDIO SEGMENTATION ANALYSIS")
    
    # Verify file exists
    if not audio_path.exists():
        print(f"[ERROR] Audio file not found: {audio_path}")
        logger.error(f"Audio file not found: {audio_path}")
        return None
    
    print(f"Audio File: {audio_path}")
    print(f"File Size: {audio_path.stat().st_size / 1024:.2f} KB")
    print(f"Segment Duration: {segment_duration}s")
    
    try:
        # Initialize service
        logger.info(f"Initializing segmentation service...")
        service = SegmentationService(sample_rate=16000)
        
        # Process audio
        logger.info(f"Processing audio file: {audio_path.name}")
        print("\nProcessing audio... This may take a moment...")
        
        result = service.process_audio(audio_path, segment_duration=segment_duration)
        
        print("\n[OK] Processing complete!")
        
        # Display results
        display_statistics(result)
        display_timeline(result.segments)
        display_segment_details(result.segments, show_all=(len(result.segments) <= 20))
        
        return result
        
    except Exception as e:
        logger.error(f"Processing failed: {str(e)}", exc_info=True)
        print(f"\n[ERROR] Processing failed: {str(e)}")
        return None


def main():
    """Main function to process audio file."""
    
    # Get audio file path from command line or use default
    if len(sys.argv) > 1:
        audio_path = Path(sys.argv[1])
    else:
        # Default path
        audio_path = Path("test_audio/ampme.wav")
        print(f"[INFO] No file path provided. Using default: {audio_path}")
    
    # Convert to absolute path
    if not audio_path.is_absolute():
        audio_path = Path.cwd() / audio_path
    
    # Process the audio file
    result = process_audio_file(audio_path, segment_duration=2.0)
    
    if result:
        # Save results
        output_path = Path("segmentation_output.json")
        save_results(result, output_path)
        
        print_header("ANALYSIS COMPLETE")
        print("Next Steps:")
        print("  1. Review the segmentation results above")
        print("  2. Check segmentation_output.json for full details")
        print("  3. Use this data to integrate with other modules")
        print("  4. Process more files to analyze different audio types")
        
    else:
        print_header("ANALYSIS FAILED")
        print("Please check the error messages above and try again.")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n[WARN] Processing interrupted by user")
        logger.warning("Processing interrupted by user")
    except Exception as e:
        logger.error(f"Fatal error: {str(e)}", exc_info=True)
        print(f"\n[ERROR] Fatal error: {str(e)}")
        sys.exit(1)
