/*
  # Add default value for difficulty column

  1. Changes
    - Add DEFAULT 'beginner' to the difficulty column in exercises table
    - This ensures that even if a difficulty value is not explicitly provided, a valid default will be used

  2. Notes
    - This prevents null value constraint violations
    - The default value of 'beginner' is the most commonly used starting difficulty level
*/

-- Add default value to difficulty column
ALTER TABLE exercises 
ALTER COLUMN difficulty SET DEFAULT 'beginner';
