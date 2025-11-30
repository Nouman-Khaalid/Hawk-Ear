"""
Hawk-Ear Logging Configuration
==============================
Centralized logging setup for all backend modules.
"""

import logging
import sys
from pathlib import Path
from datetime import datetime
from typing import Optional


def setup_logger(
    name: str = "hawk-ear",
    level: str = "INFO",
    log_file: Optional[str] = None,
    format_string: Optional[str] = None
) -> logging.Logger:
    """
    Set up and configure a logger instance.

    Args:
        name: Logger name (default: "hawk-ear")
        level: Logging level (DEBUG, INFO, WARNING, ERROR, CRITICAL)
        log_file: Optional file path to write logs to
        format_string: Optional custom format string

    Returns:
        Configured logger instance
    """
    if format_string is None:
        format_string = "%(asctime)s | %(levelname)-8s | %(name)s:%(funcName)s:%(lineno)d - %(message)s"

    # Create logger
    logger = logging.getLogger(name)
    logger.setLevel(getattr(logging, level.upper(), logging.INFO))

    # Clear existing handlers to avoid duplicates
    logger.handlers.clear()

    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(logging.DEBUG)
    console_formatter = logging.Formatter(format_string)
    console_handler.setFormatter(console_formatter)
    logger.addHandler(console_handler)

    # File handler (if specified)
    if log_file:
        log_path = Path(log_file)
        log_path.parent.mkdir(parents=True, exist_ok=True)

        file_handler = logging.FileHandler(log_file, encoding="utf-8")
        file_handler.setLevel(logging.DEBUG)
        file_handler.setFormatter(console_formatter)
        logger.addHandler(file_handler)

    return logger


def get_logger(name: str = "hawk-ear") -> logging.Logger:
    """
    Get a logger instance with the given name.

    Args:
        name: Logger name

    Returns:
        Logger instance
    """
    return logging.getLogger(name)


# Create default application logger
app_logger = setup_logger("hawk-ear", level="INFO")


class DiarizationLogger:
    """
    Specialized logger for diarization module with timing and metrics.
    """

    def __init__(self, name: str = "hawk-ear.diarization"):
        """Initialize diarization logger."""
        self.logger = setup_logger(name, level="DEBUG")
        self._start_times: dict = {}

    def info(self, message: str) -> None:
        """Log info message."""
        self.logger.info(message)

    def debug(self, message: str) -> None:
        """Log debug message."""
        self.logger.debug(message)

    def warning(self, message: str) -> None:
        """Log warning message."""
        self.logger.warning(message)

    def error(self, message: str, exc_info: bool = False) -> None:
        """Log error message."""
        self.logger.error(message, exc_info=exc_info)

    def start_timer(self, operation: str) -> None:
        """Start timing an operation."""
        self._start_times[operation] = datetime.now()
        self.debug(f"Started: {operation}")

    def end_timer(self, operation: str) -> float:
        """
        End timing an operation and return duration in milliseconds.

        Args:
            operation: Operation name that was started

        Returns:
            Duration in milliseconds
        """
        if operation not in self._start_times:
            self.warning(f"Timer '{operation}' was never started")
            return 0.0

        start_time = self._start_times.pop(operation)
        duration_ms = (datetime.now() - start_time).total_seconds() * 1000
        self.info(f"Completed: {operation} ({duration_ms:.2f}ms)")
        return duration_ms

    def log_model_load(self, model_path: str, success: bool, error: Optional[str] = None) -> None:
        """Log model loading event."""
        if success:
            self.info(f"Model loaded successfully from: {model_path}")
        else:
            self.error(f"Failed to load model from {model_path}: {error}")

    def log_audio_process(
        self,
        audio_id: str,
        duration_sec: float,
        num_speakers: int,
        processing_time_ms: float
    ) -> None:
        """Log audio processing event."""
        self.info(
            f"Processed audio '{audio_id}': "
            f"duration={duration_sec:.2f}s, "
            f"speakers={num_speakers}, "
            f"processing_time={processing_time_ms:.2f}ms"
        )

    def log_speaker_transition(
        self,
        from_speaker: str,
        to_speaker: str,
        timestamp: float,
        transition_type: str
    ) -> None:
        """Log speaker transition detection."""
        self.debug(
            f"Speaker transition at {timestamp:.3f}s: "
            f"{from_speaker} -> {to_speaker} ({transition_type})"
        )


# Create singleton diarization logger
diarization_logger = DiarizationLogger()
