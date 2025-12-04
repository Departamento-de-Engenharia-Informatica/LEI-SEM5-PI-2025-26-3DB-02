/**
 * Configura um logger estruturado com Winston.
 * Garante logs legíveis e consistentes, alinhados com boas práticas
 * arquiteturais (primeiro bullet dos Acceptance Criteria).
 */
import { createLogger, format, transports } from 'winston';

const { combine, timestamp, printf, colorize } = format;

const logFormat = printf(({ level, message, timestamp }) => {
    return `[${timestamp}] ${level}: ${message}`;
});

const Logger = createLogger({
    level: 'info',
    format: combine(
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        colorize(),
        logFormat
    ),
    transports: [new transports.Console()],
});

export default Logger;
