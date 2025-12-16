// Configura o Express: CORS, JSON, logging HTTP, prefixo da API, 404 e erros.
import express, { Application } from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import morgan from 'morgan';
import config from '../config';
import api from '../api';
import Logger from './logger';
import { errorHandler } from '../middleware/errorHandler';
import { errors as celebrateErrors } from 'celebrate';

export default function expressLoader({ app }: { app: Application }): void {
    app.enable('trust proxy');

    app.use(cors());
    app.use(bodyParser.json());

    // Logging HTTP com morgan + winston
    app.use(
        morgan(':method :url :status :response-time ms', {
            stream: { write: msg => Logger.info(msg.trim()) },
        })
    );

    // Todas as rotas OEM vivem debaixo deste prefixo
    app.use(config.api.prefix, api());

    // 404 genérico
    app.use((_req, res, _next) => {
        res.status(404).json({ error: 'Not Found' });
    });

    /**
     * Middleware do Celebrate.
     * Converte erros de validação (Joi) em respostas HTTP 400 com detalhe.
     * Deve ficar antes do handler global de erros.
     */
    app.use(celebrateErrors());
    
    // Handler global de erros
    app.use(errorHandler);
}
