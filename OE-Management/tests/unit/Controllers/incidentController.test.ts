import { Request, Response, NextFunction } from "express";
import { Result } from '../../../src/core/logic/Result';
import IncidentsController from "../../../src/controllers/incidentsController";
import { Container } from "typedi";
import config from "../../../src/config";

describe("IncidentsController", () => {
    let mockService: any;
    let controller: IncidentsController;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;

    const mockIncidentDTO = {
        id: "INC-0001",
        vesselName: "Ever Summit",
        incidentTypeId: "T-INC0001",
        severity: "MAJOR",
        status: "OPEN",
        createdBy: "user@port.com",
        description: "Crane failure",
        startTime: "2026-01-01T08:00:00Z",
        endTime: null
    };

    beforeEach(() => {
        Container.reset();

        mockService = {
            recordIncident: jest.fn(),
            listIncidents: jest.fn(),
            getIncidentById: jest.fn(),
            updateIncident: jest.fn(),
            resolveIncident: jest.fn(),
            deleteIncident: jest.fn(),
            attachVve: jest.fn(),
            detachVve: jest.fn()
        };

        Container.set(config.services.incidents.name, mockService);
        controller = new IncidentsController();

        req = { body: {}, params: {}, query: {}, headers: { authorization: "user@port.com" } };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
            send: jest.fn().mockReturnThis()
        };
        next = jest.fn();
    });

    describe("createIncident", () => {
        it("should create an incident and return 201 on success", async () => {
            req.body = { ...mockIncidentDTO };
            mockService.recordIncident.mockResolvedValue(Result.ok(mockIncidentDTO));

            await controller.createIncident(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(mockIncidentDTO);
        });

        it("should return 400 if service fails", async () => {
            req.body = {};
            mockService.recordIncident.mockResolvedValue(Result.fail("Invalid data"));

            await controller.createIncident(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: "Invalid data" });
        });
    });

    describe("listIncidents", () => {
        it("should return 200 with incidents list", async () => {
            mockService.listIncidents.mockResolvedValue(Result.ok([mockIncidentDTO]));

            await controller.listIncidents(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith([mockIncidentDTO]);
        });

        it("should return 400 if service fails", async () => {
            mockService.listIncidents.mockResolvedValue(Result.fail("Invalid filter"));

            await controller.listIncidents(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: "Invalid filter" });
        });
    });

    describe("getIncidentById", () => {
        it("should return 200 for found incident", async () => {
            req.params.id = "INC-0001";
            mockService.getIncidentById.mockResolvedValue(Result.ok(mockIncidentDTO));

            await controller.getIncidentById(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockIncidentDTO);
        });

        it("should return 404 if not found", async () => {
            req.params.id = "INC-0001";
            mockService.getIncidentById.mockResolvedValue(Result.fail("Not found"));

            await controller.getIncidentById(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ error: "Not found" });
        });
    });

    describe("updateIncident", () => {
        it("should return 200 on success", async () => {
            req.body = { ...mockIncidentDTO };
            mockService.updateIncident.mockResolvedValue(Result.ok(mockIncidentDTO));

            await controller.updateIncident(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockIncidentDTO);
        });

        it("should return 404 if service fails", async () => {
            req.body = { ...mockIncidentDTO };
            mockService.updateIncident.mockResolvedValue(Result.fail("Not found"));

            await controller.updateIncident(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ error: "Not found" });
        });
    });

    describe("resolveIncident", () => {
        it("should resolve incident and return 200", async () => {
            req.params.id = "INC-0001";
            req.body.endTime = "2026-01-01T12:00:00Z";
            mockService.resolveIncident.mockResolvedValue(Result.ok({ ...mockIncidentDTO, endTime: req.body.endTime }));

            await controller.resolveIncident(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ ...mockIncidentDTO, endTime: req.body.endTime });
        });

        it("should return 400 if service fails", async () => {
            req.params.id = "INC-0001";
            req.body.endTime = "invalid";
            mockService.resolveIncident.mockResolvedValue(Result.fail("Cannot resolve"));

            await controller.resolveIncident(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: "Cannot resolve" });
        });
    });

    describe("deleteIncident", () => {
        it("should return 200 and deleted=true", async () => {
            req.params.id = "INC-0001";
            mockService.deleteIncident.mockResolvedValue(Result.ok(true));

            await controller.deleteIncident(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ deleted: true });
        });

        it("should return 404 if service fails", async () => {
            req.params.id = "INC-0001";
            mockService.deleteIncident.mockResolvedValue(Result.fail("Not found"));

            await controller.deleteIncident(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ error: "Not found" });
        });
    });

    describe("attachVve / detachVve", () => {
        it("should attach VVE and return 200", async () => {
            req.params.id = "INC-0001";
            req.body.vveId = "VVE-001";
            mockService.attachVve.mockResolvedValue(Result.ok(true));

            await controller.attachVve(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ attached: true });
        });

        it("should detach VVE and return 200", async () => {
            req.params.id = "INC-0001";
            req.body.vveId = "VVE-001";
            mockService.detachVve.mockResolvedValue(Result.ok(true));

            await controller.detachVve(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ detached: true });
        });
    });
});
