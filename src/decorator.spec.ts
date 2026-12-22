import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants'
import {
    CustomParamFactory,
    ExecutionContext,
    HttpArgumentsHost,
    RpcArgumentsHost,
    Type,
    WsArgumentsHost,
} from '@nestjs/common/interfaces'
import { Request as ExpressRequest } from 'express'
import { FastifyRequest } from 'fastify'
import { Paginate, PaginateQuery } from './decorator'

// eslint-disable-next-line @typescript-eslint/ban-types
function getParamDecoratorFactory<T>(decorator: Function): CustomParamFactory {
    class Test {
        public test(@decorator() _value: T): void {
            //
        }
    }
    const args = Reflect.getMetadata(ROUTE_ARGS_METADATA, Test, 'test')
    return args[Object.keys(args)[0]].factory
}
const decoratorfactory = getParamDecoratorFactory<PaginateQuery>(Paginate)

function expressContextFactory(query: ExpressRequest['query']): ExecutionContext {
    const mockContext: ExecutionContext = {
        getType: <ContextType>() => 'http' as ContextType,
        switchToHttp: (): HttpArgumentsHost =>
            Object({
                getRequest: (): Partial<ExpressRequest> =>
                    Object({
                        protocol: 'http',
                        get: () => 'localhost',
                        originalUrl: '/items?search=2423',
                        query: query,
                    }),
            }),
        getClass: <T = any>(): Type<T> => {
            throw new Error('Function not implemented.')
        },
        getHandler: (): (() => void) => {
            throw new Error('Function not implemented.')
        },
        getArgs: <T extends Array<any> = any[]>(): T => {
            throw new Error('Function not implemented.')
        },
        getArgByIndex: <T = any>(): T => {
            throw new Error('Function not implemented.')
        },
        switchToRpc: (): RpcArgumentsHost => {
            throw new Error('Function not implemented.')
        },
        switchToWs: (): WsArgumentsHost => {
            throw new Error('Function not implemented.')
        },
    }
    return mockContext
}

function fastifyContextFactory(
    query: FastifyRequest['query'],
    host: Partial<Pick<FastifyRequest, 'host' | 'hostname'>> = { host: 'localhost', hostname: 'localhost' }
): ExecutionContext {
    const mockContext: ExecutionContext = {
        getType: <ContextType>() => 'http' as ContextType,
        switchToHttp: (): HttpArgumentsHost =>
            Object({
                getRequest: (): Partial<FastifyRequest> =>
                    Object({
                        protocol: 'http',
                        ...host,
                        url: '/items?search=2423',
                        originalUrl: '/items?search=2423',
                        query: query,
                    }),
            }),
        getClass: <T = any>(): Type<T> => {
            throw new Error('Function not implemented.')
        },
        getHandler: (): (() => void) => {
            throw new Error('Function not implemented.')
        },
        getArgs: <T extends Array<any> = any[]>(): T => {
            throw new Error('Function not implemented.')
        },
        getArgByIndex: <T = any>(): T => {
            throw new Error('Function not implemented.')
        },
        switchToRpc: (): RpcArgumentsHost => {
            throw new Error('Function not implemented.')
        },
        switchToWs: (): WsArgumentsHost => {
            throw new Error('Function not implemented.')
        },
    }
    return mockContext
}

describe('Decorator', () => {
    it('should handle express undefined query fields', () => {
        const context = expressContextFactory({})

        const result: PaginateQuery = decoratorfactory(null, context)

        expect(result).toStrictEqual({
            page: undefined,
            limit: undefined,
            sortBy: undefined,
            search: undefined,
            searchBy: undefined,
            filterExpression: undefined,
            filter: undefined,
            select: undefined,
            cursor: undefined,
            withDeleted: undefined,
            path: 'http://localhost/items',
        })
    })

    it('should handle fastify undefined query fields', () => {
        const context = fastifyContextFactory({})

        const result: PaginateQuery = decoratorfactory(null, context)

        expect(result).toStrictEqual({
            page: undefined,
            limit: undefined,
            sortBy: undefined,
            search: undefined,
            searchBy: undefined,
            filterExpression: undefined,
            filter: undefined,
            select: undefined,
            cursor: undefined,
            withDeleted: undefined,
            path: 'http://localhost/items',
        })
    })

    it('should parse a bare filter= param into filterExpression', () => {
        const context = expressContextFactory({ filter: 'color=$eq:black AND age=$gte:3' })
        const result: PaginateQuery = decoratorfactory(null, context)
        expect(result.filterExpression).toBe('color=$eq:black AND age=$gte:3')
        expect(result.filter).toBeUndefined()
    })

    it('should handle express defined query fields', () => {
        const context = expressContextFactory({
            page: '1',
            limit: '20',
            sortBy: ['id:ASC', 'createdAt:DESC'],
            search: 'white',
            withDeleted: 'true',
            'filter.name': '$not:$eq:Kitty',
            'filter.createdAt': ['$gte:2020-01-01', '$lte:2020-12-31'],
            select: ['name', 'createdAt'],
            cursor: 'abc123',
        })

        const result: PaginateQuery = decoratorfactory(null, context)

        expect(result).toStrictEqual({
            page: 1,
            limit: 20,
            sortBy: [
                ['id', 'ASC'],
                ['createdAt', 'DESC'],
            ],
            search: 'white',
            searchBy: undefined,
            filterExpression: undefined,
            withDeleted: true,
            select: ['name', 'createdAt'],
            path: 'http://localhost/items',
            filter: {
                name: '$not:$eq:Kitty',
                createdAt: ['$gte:2020-01-01', '$lte:2020-12-31'],
            },
            cursor: 'abc123',
        })
    })

    it('should parse polymorphic (~) sort groups into column arrays', () => {
        const context = expressContextFactory({
            sortBy: ['bestFriend.age~nemesis.age:ASC', 'name:DESC'],
        })

        const result: PaginateQuery = decoratorfactory(null, context)

        expect(result.sortBy).toStrictEqual([
            [['bestFriend.age', 'nemesis.age'], 'ASC'],
            ['name', 'DESC'],
        ])
    })

    it('should handle fastify defined query fields', () => {
        const context = fastifyContextFactory({
            page: '1',
            limit: '20',
            sortBy: ['id:ASC', 'createdAt:DESC'],
            search: 'white',
            withDeleted: 'false',
            'filter.name': '$not:$eq:Kitty',
            'filter.createdAt': ['$gte:2020-01-01', '$lte:2020-12-31'],
            select: ['name', 'createdAt'],
            cursor: 'abc123',
        })

        const result: PaginateQuery = decoratorfactory(null, context)

        expect(result).toStrictEqual({
            page: 1,
            limit: 20,
            sortBy: [
                ['id', 'ASC'],
                ['createdAt', 'DESC'],
            ],
            search: 'white',
            searchBy: undefined,
            filterExpression: undefined,
            withDeleted: false,
            path: 'http://localhost/items',
            filter: {
                name: '$not:$eq:Kitty',
                createdAt: ['$gte:2020-01-01', '$lte:2020-12-31'],
            },
            select: ['name', 'createdAt'],
            cursor: 'abc123',
        })
    })

    it('should keep the port in the path with fastify 5', () => {
        const context = fastifyContextFactory({}, { host: 'localhost:3000', hostname: 'localhost' })

        const result: PaginateQuery = decoratorfactory(null, context)

        expect(result.path).toBe('http://localhost:3000/items')
    })

    it('should keep the port in the path with fastify 4', () => {
        const context = fastifyContextFactory({}, { hostname: 'localhost:3000' })

        const result: PaginateQuery = decoratorfactory(null, context)

        expect(result.path).toBe('http://localhost:3000/items')
    })

    it('should use default params if not valid values provided', () => {
        const context = fastifyContextFactory({
            page: 'NOTANUMBER',
            limit: 'NOTANUMBER',
            sortBy: ['NOTEXISTEN:BLABLA'],
            search: 'white',
            'filter.notUsed': '$fake:$eqaa:Kitty',
            'filter.notUsedSecond': 'something',
            select: ['notExisted'],
            cursor: 'abc123',
        })

        const result: PaginateQuery = decoratorfactory(null, context)

        expect(result).toStrictEqual({
            page: undefined,
            limit: undefined,
            sortBy: [['NOTEXISTEN', 'BLABLA']],
            search: 'white',
            searchBy: undefined,
            filterExpression: undefined,
            withDeleted: undefined,
            path: 'http://localhost/items',
            filter: {
                notUsed: '$fake:$eqaa:Kitty',
                notUsedSecond: 'something',
            },
            select: ['notExisted'],
            cursor: 'abc123',
        })
    })
})
