import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import { buildSubgraphSchema } from '@apollo/subgraph';
import { gql } from 'graphql-tag';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read the schema from the subgraphs directory
const typeDefs = gql(readFileSync(join(__dirname, '../subgraphs/repos.graphql'), 'utf-8'));

// Mock data
const repositories = [
  {
    id: '1001',
    name: 'cosmo',
    fullName: 'wundergraph/cosmo',
    description: 'The open-source GraphQL Federation platform',
    ownerId: '101',
    visibility: 'PUBLIC',
    defaultBranch: 'main',
    isArchived: false,
    isFork: false,
    stargazerCount: 1247,
    forkCount: 89,
    openIssuesCount: 23,
    createdAt: '2023-03-15T10:00:00Z',
    updatedAt: '2024-01-15T14:30:00Z',
    pushedAt: '2024-01-15T12:15:00Z',
    url: 'https://github.com/wundergraph/cosmo',
    homepageUrl: 'https://cosmo.wundergraph.com',
    topics: ['graphql', 'federation', 'api-gateway', 'typescript'],
  },
  {
    id: '1002',
    name: 'wundergraph',
    fullName: 'wundergraph/wundergraph',
    description: 'WunderGraph - The API Developer Platform',
    ownerId: '101',
    visibility: 'PUBLIC',
    defaultBranch: 'main',
    isArchived: false,
    isFork: false,
    stargazerCount: 3542,
    forkCount: 156,
    openIssuesCount: 45,
    createdAt: '2021-06-10T08:00:00Z',
    updatedAt: '2024-01-14T16:20:00Z',
    pushedAt: '2024-01-14T15:45:00Z',
    url: 'https://github.com/wundergraph/wundergraph',
    homepageUrl: 'https://wundergraph.com',
    topics: ['graphql', 'api', 'backend', 'typescript', 'nextjs'],
  },
  {
    id: '1003',
    name: 'linux',
    fullName: 'torvalds/linux',
    description: 'Linux kernel source tree',
    ownerId: '2',
    visibility: 'PUBLIC',
    defaultBranch: 'master',
    isArchived: false,
    isFork: false,
    stargazerCount: 175000,
    forkCount: 52000,
    openIssuesCount: 0,
    createdAt: '2011-09-04T22:48:12Z',
    updatedAt: '2024-01-15T18:00:00Z',
    pushedAt: '2024-01-15T17:30:00Z',
    url: 'https://github.com/torvalds/linux',
    homepageUrl: null,
    topics: ['linux', 'kernel', 'operating-system'],
  },
  {
    id: '1004',
    name: 'Hello-World',
    fullName: 'octocat/Hello-World',
    description: 'My first repository on GitHub!',
    ownerId: '1',
    visibility: 'PUBLIC',
    defaultBranch: 'main',
    isArchived: false,
    isFork: false,
    stargazerCount: 2145,
    forkCount: 1890,
    openIssuesCount: 5,
    createdAt: '2011-01-26T19:01:12Z',
    updatedAt: '2024-01-12T10:00:00Z',
    pushedAt: '2024-01-10T08:30:00Z',
    url: 'https://github.com/octocat/Hello-World',
    homepageUrl: null,
    topics: ['hello-world', 'tutorial'],
  },
];

const resolvers = {
  Query: {
    repository: (_: any, { owner, name }: { owner: string; name: string }) => {
      return repositories.find(r => r.fullName === `${owner}/${name}`);
    },
    repositories: (_: any, { first = 10 }: { first?: number }) => {
      return repositories.slice(0, first);
    },
    searchRepositories: (_: any, { query }: { query: string }) => {
      const lowerQuery = query.toLowerCase();
      return repositories.filter(r => 
        r.name.toLowerCase().includes(lowerQuery) ||
        r.description?.toLowerCase().includes(lowerQuery) ||
        r.topics.some(t => t.toLowerCase().includes(lowerQuery))
      );
    },
  },
  Mutation: {
    createRepository: (_: any, { input }: any) => {
      const newRepo = {
        id: `${Date.now()}`,
        name: input.name,
        fullName: `owner/${input.name}`,
        description: input.description || null,
        ownerId: input.ownerId,
        visibility: input.visibility,
        defaultBranch: 'main',
        isArchived: false,
        isFork: false,
        stargazerCount: 0,
        forkCount: 0,
        openIssuesCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        pushedAt: null,
        url: `https://github.com/owner/${input.name}`,
        homepageUrl: null,
        topics: [],
      };
      repositories.push(newRepo);
      return newRepo;
    },
    updateRepository: (_: any, { id, input }: any) => {
      const repo = repositories.find(r => r.id === id);
      if (!repo) throw new Error('Repository not found');
      
      Object.assign(repo, {
        ...input,
        updatedAt: new Date().toISOString(),
      });
      return repo;
    },
    archiveRepository: (_: any, { id }: { id: string }) => {
      const repo = repositories.find(r => r.id === id);
      if (!repo) throw new Error('Repository not found');
      
      repo.isArchived = true;
      repo.updatedAt = new Date().toISOString();
      return repo;
    },
  },
  Repository: {
    __resolveReference(ref: any) {
      return repositories.find(r => r.id === ref.id);
    },
    owner: (repo: any) => {
      console.log('[REPOS DEBUG] Resolving owner for repo:', {
        repoId: repo.id,
        repoName: repo.name,
        ownerId: repo.ownerId
      });
      
      // Return just the reference - let the users subgraph resolve the actual type
      const ownerRef = { id: repo.ownerId };
      console.log('[REPOS DEBUG] Returning owner reference:', ownerRef);
      
      return ownerRef;
    },
  },
  User: {
    __resolveReference(ref: any) {
      return { __typename: 'User', id: ref.id };
    },
  },
  Organization: {
    __resolveReference(ref: any) {
      return { __typename: 'Organization', id: ref.id };
    },
  },
};

const server = new ApolloServer({
  schema: buildSubgraphSchema({ typeDefs, resolvers }),
});

const PORT = 4002;

startStandaloneServer(server, {
  listen: { port: PORT },
}).then(({ url }) => {
  console.log(`🚀 Repos subgraph ready at ${url}`);
});