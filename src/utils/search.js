export function matchesSearch(name, query) {
    //tidy up the query: trim it and make it lowercase
    query = query.trim().toLowerCase();
    name = name.toLowerCase(); //in case its not
    return name.includes(query);
}