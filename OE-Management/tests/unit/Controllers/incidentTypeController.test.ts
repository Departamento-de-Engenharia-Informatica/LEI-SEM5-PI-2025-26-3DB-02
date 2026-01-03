import { Request, Response, NextFunction } from "express";
import { Result } from "../../../src/core/logic/Result";
import IncidentTypesController from "../../../src/controllers/incidentTypesController";
import { Container } from "typedi";
import config from "../../../src/config";

describe("IncidentTypesController", () => {
    let mockService: any;
    let controller: IncidentTypesController;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;

    const mockTypeDTO = {
        code: "T-INC0001",
        name: "Crane Malfunction",
        description: "Crane failure",
        severity: "MAJOR",
        parentTypeCode: null
    };

    beforeEach(() => {
        Container.reset();

        mockService = {
            createType: jest.fn(),
            listAll: jest.fn(),
            getByCode: jest.fn(),
            updateType: jest.fn(),
            deleteType: jest.fn()
        };

        Container.set(config.services.incidentTypes.name, mockService);
        controller = new IncidentTypesController();

        req = { body: {}, params: {}, query: {} };
        res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis(), send: jest.fn().mockReturnThis() };
        next = jest.fn();
    });

    describe("createIncidentType", () => {
        it("should create type and return 201", async () => {
            req.body = { ...mockTypeDTO };
            mockService.createType.mockResolvedValue(Result.ok(mockTypeDTO));

            await controller.createIncidentType(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(mockTypeDTO);
        });

        it("should return 400 if service fails", async () => {
            mockService.createType.mockResolvedValue(Result.fail("Invalid data"));
            await controller.createIncidentType(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: "Invalid data" });
        });
    });

    describe("listAll", () => {
        it("should return 200 with type list", async () => {
            mockService.listAll.mockResolvedValue(Result.ok([mockTypeDTO]));

            await controller.listAll(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith([mockTypeDTO]);
        });

        it("should return 400 if service fails", async () => {
            mockService.listAll.mockResolvedValue(Result.fail("Invalid filter"));

            await controller.listAll(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: "Invalid filter" });
        });
    });

    describe("getByCode", () => {
        it("should return 200 if found", async () => {
            req.params.code = "T-INC0001";
            mockService.getByCode.mockResolvedValue(Result.ok(mockTypeDTO));

            await controller.getByCode(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockTypeDTO);
        });

        it("should return 404 if not found", async () => {
            req.params.code = "T-INC0001";
            mockService.getByCode.mockResolvedValue(Result.fail("Not found"));

            await controller.getByCode(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ error: "Not found" });
        });
    });

    describe("updateIncidentType", () => {
        it("should return 200 on success", async () => {
            req.params.code = "T-INC0001";
            req.body = { ...mockTypeDTO };
            mockService.updateType.mockResolvedValue(Result.ok(mockTypeDTO));

            await controller.updateIncidentType(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockTypeDTO);
        });

        it("should return 400 if service fails", async () => {
            req.params.code = "T-INC0001";
            mockService.updateType.mockResolvedValue(Result.fail("Cannot update"));

            await controller.updateIncidentType(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: "Cannot update" });
        });
    });

    describe("deleteIncidentType", () => {
        it("should return 204 on success", async () => {
            req.params.code = "T-INC0001";
            mockService.deleteType.mockResolvedValue(Result.ok());

            await controller.deleteIncidentType(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(204);
            expect(res.send).toHaveBeenCalled();
        });

        it("should return 404 if service fails", async () => {
            req.params.code = "T-INC0001";
            mockService.deleteType.mockResolvedValue(Result.fail("Not found"));

            await controller.deleteIncidentType(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ error: "Not found" });
        });
    });
});
