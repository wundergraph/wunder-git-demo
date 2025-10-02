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
const typeDefs = gql(readFileSync(join(__dirname, '../subgraphs/users.graphql'), 'utf-8'));

// Mock data
const users = [
  {
    id: '1',
    login: 'octocat',
    name: 'The Octocat',
    email: 'octocat@github.com',
    avatarUrl: 'https://avatars.githubusercontent.com/u/583231',
    bio: 'GitHub mascot and friendly octopus-cat hybrid',
    company: 'GitHub',
    location: 'San Francisco',
    websiteUrl: 'https://github.com/octocat',
    twitterUsername: 'github',
    url: 'https://github.com/octocat',
    createdAt: '2011-01-25T18:44:36Z',
    updatedAt: '2024-01-15T10:30:00Z',
    followers: 5420,
    following: 12,
    isFollowingViewer: false,
    isViewerFollowing: true,
  },
  {
    id: '2',
    login: 'torvalds',
    name: 'Linus Torvalds',
    email: 'torvalds@linux-foundation.org',
    avatarUrl: 'https://avatars.githubusercontent.com/u/1024025',
    bio: 'Creator of Linux and Git',
    company: 'Linux Foundation',
    location: 'Portland, OR',
    websiteUrl: 'https://www.kernel.org',
    twitterUsername: null,
    url: 'https://github.com/torvalds',
    createdAt: '2011-09-03T15:26:22Z',
    updatedAt: '2024-01-10T08:15:00Z',
    followers: 185000,
    following: 0,
    isFollowingViewer: false,
    isViewerFollowing: false,
  },
];

const organizations = [
  {
    id: '101',
    login: 'wundergraph',
    name: 'WunderGraph',
    email: 'hello@wundergraph.com',
    avatarUrl: 'https://avatars.githubusercontent.com/u/64281914',
    description: 'The API Developer Platform',
    websiteUrl: 'https://wundergraph.com',
    url: 'https://github.com/wundergraph',
    createdAt: '2020-04-28T12:00:00Z',
    updatedAt: '2024-01-15T14:20:00Z',
    isVerified: true,
    members: 25,
  },
  {
    id: '102',
    login: 'github',
    name: 'GitHub',
    email: 'support@github.com',
    avatarUrl: 'https://avatars.githubusercontent.com/u/9919',
    description: 'How people build software',
    websiteUrl: 'https://github.com',
    url: 'https://github.com/github',
    createdAt: '2008-04-10T08:00:00Z',
    updatedAt: '2024-01-15T16:45:00Z',
    isVerified: true,
    members: 500,
  },
];

const resolvers = {
  Query: {
    user: (_: any, { login }: { login: string }) => {
      return users.find(u => u.login === login);
    },
    organization: (_: any, { login }: { login: string }) => {
      return organizations.find(o => o.login === login);
    },
    viewer: () => {
      return users[0]; // Return octocat as the viewer
    },
  },
  Mutation: {
    updateUserProfile: (_: any, { input }: any) => {
      const user = users[0];
      return { ...user, ...input, updatedAt: new Date().toISOString() };
    },
    followUser: (_: any, { userId }: { userId: string }) => {
      const user = users.find(u => u.id === userId);
      if (user) {
        return { ...user, followers: user.followers + 1, isViewerFollowing: true };
      }
      throw new Error('User not found');
    },
    unfollowUser: (_: any, { userId }: { userId: string }) => {
      const user = users.find(u => u.id === userId);
      if (user) {
        return { ...user, followers: Math.max(0, user.followers - 1), isViewerFollowing: false };
      }
      throw new Error('User not found');
    },
  },
  Owner: {
    __resolveType(obj: any) {
      console.log('[USERS DEBUG] __resolveType called with:', obj);
      const resolvedType = obj.members !== undefined ? 'Organization' : 'User';
      console.log('[USERS DEBUG] Resolved type to:', resolvedType);
      return resolvedType;
    },
    __resolveReference(ref: any) {
      console.log('[USERS DEBUG] __resolveReference called with:', ref);
      const user = users.find(u => u.id === ref.id);
      if (user) {
        console.log('[USERS DEBUG] Found user:', user.login);
        return user;
      }
      const org = organizations.find(o => o.id === ref.id);
      if (org) {
        console.log('[USERS DEBUG] Found organization:', org.login);
        return org;
      }
      console.log('[USERS DEBUG] No user or organization found for id:', ref.id);
      return null;
    },
  },
  User: {
    __resolveReference(ref: any) {
      return users.find(u => u.id === ref.id);
    },
    contributionsCollection: () => ({
      totalCommitContributions: 1247,
      totalIssueContributions: 89,
      totalPullRequestContributions: 156,
      totalRepositoryContributions: 42,
    }),
    repositories: () => ({
      totalCount: 42,
      nodes: [], // Will be resolved by repos subgraph
    }),
    organizations: (user: any) => {
      // Return organizations the user belongs to
      return user.id === '1' ? [organizations[0]] : [];
    },
  },
  Organization: {
    __resolveReference(ref: any) {
      return organizations.find(o => o.id === ref.id);
    },
    repositories: () => ({
      totalCount: 0,
      nodes: [], // Will be resolved by repos subgraph
    }),
  },
  Repository: {
    __resolveReference(ref: any) {
      return { id: ref.id };
    },
  },
};

const server = new ApolloServer({
  schema: buildSubgraphSchema({ typeDefs, resolvers }),
});

const PORT = 4001;

startStandaloneServer(server, {
  listen: { port: PORT },
}).then(({ url }) => {
  console.log(`🚀 Users subgraph ready at ${url}`);
});