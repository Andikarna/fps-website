export class MatchStatsValidator {
    /**
     * Domain rules validation for game scores submitted from client
     */
    static validate(kills, headshots, accuracy) {
        // Game limit rules:
        // 1. Headshots cannot exceed total kills
        if (headshots > kills)
            return false;
        // 2. Accuracy must be between 0% and 100%
        if (accuracy < 0 || accuracy > 100)
            return false;
        // 3. Prevent bot/impossible stats (e.g. 50 kills in short game is possible, but let's place safe limits)
        if (kills > 500)
            return false;
        return true;
    }
}
