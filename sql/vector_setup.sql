-- 1. Enable the pgvector extension to work with embeddings
create extension if not exists vector;

-- 2. Create the documents table
create table if not exists documents (
  id bigserial primary key,
  content text not null,               -- The actual text chunk
  metadata jsonb,                      -- File name, page number, etc.
  embedding vector(768)                -- Embedding vector (nomic-embed-text uses 768 dimensions)
);

-- 3. Create a function for similarity search (to be used later in the UI)
create or replace function match_documents (
  query_embedding vector(768),
  match_threshold float,
  match_count int
)
returns table (
  id bigint,
  content text,
  metadata jsonb,
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    documents.id,
    documents.content,
    documents.metadata,
    1 - (documents.embedding <=> query_embedding) as similarity
  from documents
  where 1 - (documents.embedding <=> query_embedding) > match_threshold
  order by documents.embedding <=> query_embedding
  limit match_count;
end;
$$;
