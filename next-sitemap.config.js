const withdrawnTitleen = require("./src/libs/constants/withdrawnTitleen.json");

/** Locale path prefixes: default (en) has no prefix; also cover /en for safety. */
const localePrefixes = ["", "/ja", "/zh-Hans", "/fr", "/es", "/ko", "/en"];

const withdrawnExcludes = withdrawnTitleen.flatMap((slug) =>
  localePrefixes.map((prefix) => `${prefix}/${slug}`)
);

const privatePathExcludes = localePrefixes.flatMap((prefix) => [
  `${prefix}/dev`,
  `${prefix}/dev/*`,
  `${prefix}/board`,
  `${prefix}/board/*`,
  `${prefix}/404`,
  `${prefix}/500`,
  `${prefix}/redirect-form`,
  `${prefix}/author`,
]);

const nonPrimaryLocalePrefixes = ["/zh-Hans", "/fr", "/es", "/ko"];
const nonPrimaryTaxonomyExcludes = nonPrimaryLocalePrefixes.flatMap(
  (prefix) => [
    `${prefix}/keyword/*`,
    `${prefix}/author/*`,
    `${prefix}/era/*`,
    `${prefix}/personname/*`,
  ]
);

/** @type {import('next-sitemap').IConfig} */
const config = {
  siteUrl: process.env.SITE_URL || "https://emakimono.com",
  generateRobotsTxt: true,
  exclude: [
    ...withdrawnExcludes,
    ...privatePathExcludes,
    ...nonPrimaryTaxonomyExcludes,
  ],
  robotsTxtOptions: {
    policies: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/dev/", "/board/"],
      },
    ],
  },
};

module.exports = config;

// https://yukimasablog.com/nextjs-sitemap
